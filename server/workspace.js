const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const store = require('./db');
const { getLanguage, detectAll, IS_WIN } = require('./languages');
const { buildWorkspace, stripSolution, withHeader } = require('./templates');
const { closeVsCodeWindow, detectWindowSupport, getWindowSupport, PLATFORM } = require('./vscodeWindow');
const { fail } = require('./i18n');

const { workspaceDir: ROOT } = require('./config');
const QUESTION_QUERY = `query($slug:String!){question(titleSlug:$slug){
  questionFrontendId title titleSlug isPaidOnly difficulty content exampleTestcases metaData
  codeSnippets{langSlug code}
}}`;

const DOC_TEXT = {
  tr: {
    open: "LeetCode'da aç",
    running: 'Çalıştırma',
    debug: 'hata ayıklayıcıyla çalıştır',
    tests: '{tests} dosyasındaki örnek testler LeetCode örnekleriyle karşılaştırılır (sırası önemsiz cevaplarda FARKLI görünebilir).',
    files: 'Çözümünü **{solution}** dosyasına yaz. Testler ve yardımcı sınıflar ayrı dosyalarda; ortam kapatılınca sadece çözüm dosyası kaydedilir.',
    noTests: 'Otomatik test yok',
    description: 'Açıklama',
    premium: "_Bu problem LeetCode Premium. Uygulama LeetCode'a hesapsız bağlandığı için açıklamasını, kod şablonunu ve örnek testlerini alamaz; Premium aboneliğin varsa problemi LeetCode'da açabilirsin._",
    missing: '_Açıklama alınamadı._',
    task: 'Testleri calistir',
    launch: 'Calistir',
  },
  en: {
    open: 'Open on LeetCode',
    running: 'Running',
    debug: 'run with the debugger',
    tests: 'The example tests in {tests} are compared with the LeetCode examples (answers whose order does not matter may show as DIFFERENT).',
    files: 'Write your solution in **{solution}**. Tests and helper classes live in separate files; only the solution file is saved when the environment is closed.',
    noTests: 'No automatic tests',
    description: 'Description',
    premium: '_This is a LeetCode Premium problem. The app connects to LeetCode without an account, so it cannot fetch the description, code template or example tests; if you have Premium you can open the problem on LeetCode._',
    missing: '_The description could not be fetched._',
    task: 'Run tests',
    launch: 'Run',
  },
};

function fileLang() {
  return store.getSetting('file_lang', null) === 'en' ? 'en' : 'tr';
}

function slugOf(problem) {
  const m = /^https?:\/\/(?:www\.)?leetcode\.(?:com|cn)\/problems\/([^/?#]+)/i.exec(problem.url || '');
  const slug = m ? m[1].toLowerCase() : '';
  return /^[a-z0-9-]+$/.test(slug) ? slug : null;
}

function safeName(problem) {
  const raw = slugOf(problem) || String(problem.title || '').toLowerCase();
  const base = raw.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'problem';
  const num = Number.isInteger(problem.lc_number) ? String(problem.lc_number).padStart(4, '0') : `p${Number(problem.id) || 0}`;
  return `${num}-${base}`.slice(0, 80);
}

function isInsideRoot(dir) {
  const rel = path.relative(path.resolve(ROOT), path.resolve(dir));
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

const SHELL_UNSAFE = /["%!^&|<>`$\r\n]/;
const WORKSPACE_MARKER = '.lc-workspace';

function assertSafeDir(dir) {
  if (!isInsideRoot(dir) || SHELL_UNSAFE.test(dir)) throw fail(500, 'unsafe_path');
}

async function fetchQuestion(slug) {
  if (!slug) return null;
  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query: QUESTION_QUERY, variables: { slug } }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error('LeetCode ' + res.status);
  const json = await res.json();
  return json.data?.question || null;
}

function getPrefs() {
  const support = getWindowSupport();
  return {
    confirmCloseWorkspace: store.getSetting('confirm_close_workspace', true),
    autoCloseVsCode: support.supported && store.getSetting('auto_close_vscode', true),
    autoSave: store.getSetting('auto_save', true),
    autoCloseSupported: support.supported,
    autoCloseNote: support.note,
    platform: PLATFORM,
    lastLang: store.getSetting('last_lang', null),
    uiLang: store.getSetting('ui_lang', null),
    fileLang: store.getSetting('file_lang', null),
  };
}

function workspaceSettings(marker, autoSave) {
  const settings = { 'window.title': `\${dirty}\${activeEditorShort}\${separator}[${marker}] LeetCode\${separator}\${appName}` };
  if (autoSave) {
    settings['files.autoSave'] = 'afterDelay';
    settings['files.autoSaveDelay'] = 1000;
  }
  return JSON.stringify(settings, null, 2);
}

function applyAutoSaveToActive() {
  const ws = getActive();
  if (!ws || !ws.marker) return;
  try {
    fs.mkdirSync(path.join(ws.dir, '.vscode'), { recursive: true });
    fs.writeFileSync(path.join(ws.dir, '.vscode', 'settings.json'), workspaceSettings(ws.marker, getPrefs().autoSave));
  } catch (err) {
    console.error(err.message);
  }
}

function getActive() {
  return store.getSetting('workspace', null);
}

function describe(ws) {
  if (!ws) return null;
  const lang = getLanguage(ws.lang);
  return { problemId: ws.problemId, lang: ws.lang, langLabel: lang?.label || ws.lang, dir: ws.dir, file: ws.file, openedAt: ws.openedAt };
}

function vscodeFiles(langDef, langInfo, text) {
  const files = {};
  const task = {
    label: text.task,
    type: 'shell',
    command: langDef.run(langInfo.runner),
    group: { kind: 'build', isDefault: true },
    problemMatcher: [],
    presentation: { reveal: 'always', clear: true },
  };
  if (IS_WIN) task.options = { shell: { executable: 'cmd.exe', args: ['/d', '/c'] } };
  files['.vscode/tasks.json'] = JSON.stringify({ version: '2.0.0', tasks: [task] }, null, 2);
  if (langDef.debug) {
    const conf = { name: text.launch, type: langDef.debug.type, request: 'launch', program: '${workspaceFolder}/' + langDef.debug.program, console: 'integratedTerminal' };
    if (langDef.debug.runtimeArgs) conf.runtimeArgs = langDef.debug.runtimeArgs;
    if (langDef.debug.type === 'debugpy') conf.justMyCode = true;
    files['.vscode/launch.json'] = JSON.stringify({ version: '0.2.0', configurations: [conf] }, null, 2);
  }
  if (langDef.extensions.length) files['.vscode/extensions.json'] = JSON.stringify({ recommendations: [langDef.extensions[langDef.extensions.length - 1]] }, null, 2);
  return files;
}

function projectFiles(langDef, langInfo) {
  if (langDef.id === 'csharp') {
    return {
      'Solution.csproj': `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net${langInfo.dotnetMajor || 8}.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>disable</Nullable>
    <NoWarn>CS8632;CS0161</NoWarn>
  </PropertyGroup>
</Project>
`,
    };
  }
  if (langDef.id === 'go') return { 'go.mod': 'module solution\n\ngo 1.21\n' };
  return {};
}

function problemDoc(problem, question, langDef, langInfo, built, text) {
  const title = `${problem.lc_number != null ? problem.lc_number + '. ' : ''}${problem.title}`;
  const parts = [`# ${title}`, ''];
  const meta = [problem.difficulty, problem.url ? `[${text.open}](${problem.url})` : null].filter(Boolean).join(' · ');
  if (meta) parts.push(meta, '');
  parts.push(`## ${text.running}`, '', `- ${text.files.replace('{solution}', langDef.mainFile)}`, `- **Ctrl+Shift+B**: \`${langDef.run(langInfo.runner)}\``);
  if (langDef.debug) parts.push(`- **F5**: ${text.debug}`);
  parts.push(built.hasTests ? `- ${text.tests.replace('{tests}', built.testFile)}` : `- ${text.noTests}: ${built.testNote}`, '');
  parts.push(`## ${text.description}`, '');
  if (question?.isPaidOnly && !question?.content) parts.push(text.premium);
  else if (question?.content) parts.push(question.content);
  else parts.push(text.missing);
  return parts.join('\n') + '\n';
}

function launchVsCode(dir, file) {
  assertSafeDir(dir);
  const target = path.join(dir, file);
  if (SHELL_UNSAFE.test(target)) throw fail(500, 'unsafe_path');
  const options = { detached: true, stdio: 'ignore', windowsHide: true };
  const child = IS_WIN ? spawn(`code "${dir}" "${target}"`, { ...options, shell: true }) : spawn('code', [dir, target], options);
  child.on('error', err => console.error(err.message));
  child.unref();
}

async function openWorkspace(problemId, langId, options = {}) {
  const problem = store.getProblem(problemId);
  if (!problem) throw fail(404, 'not_found');
  const active = getActive();
  if (active && active.problemId !== problemId) {
    const other = store.getProblem(active.problemId);
    throw fail(409, 'close_other_first', { title: other ? other.title : '#' + active.problemId });
  }
  const { vscode, languages } = await detectAll();
  if (!vscode) throw fail(400, 'vscode_missing');

  if (active) {
    if (active.lang !== langId) throw fail(409, 'ws_other_lang', { lang: describe(active).langLabel });
    if (!fs.existsSync(active.dir)) throw fail(409, 'ws_dir_missing');
    launchVsCode(active.dir, active.file);
    return { workspace: describe(active), warnings: [], reopened: true };
  }

  const langDef = getLanguage(langId);
  const langInfo = languages.find(l => l.id === langId);
  if (!langDef || !langInfo) throw fail(400, 'unknown_lang');
  if (!langInfo.available) throw fail(400, langInfo.installHint.key);

  const warnings = [];
  let question = null;
  try {
    question = await fetchQuestion(slugOf(problem));
    if (!slugOf(problem)) warnings.push({ key: 'warn_no_link' });
    else if (!question) warnings.push({ key: 'warn_not_found' });
    else if (question.isPaidOnly && !(question.codeSnippets && question.codeSnippets.length)) warnings.push({ key: 'warn_premium' });
  } catch (err) {
    warnings.push({ key: 'warn_unreachable', params: { message: err.message } });
  }
  if (question?.isPaidOnly && !options.confirmPremium) throw fail(409, 'premium_confirm', { title: problem.title });

  const lang = fileLang();
  const text = DOC_TEXT[lang];
  const built = buildWorkspace(langDef, question, lang);
  const restored = problem.code && problem.code_lang === langId;
  if (problem.code && problem.code_lang !== langId) warnings.push({ key: 'warn_code_other_lang', params: { lang: getLanguage(problem.code_lang)?.label || problem.code_lang } });
  if (langInfo.extensionHint) warnings.push(langInfo.extensionHint);

  let dir = path.join(ROOT, safeName(problem));
  assertSafeDir(dir);
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    dir = `${dir}-${Date.now().toString(36)}`;
  }
  const marker = `LT-${problem.id}-${Date.now().toString(36)}`;
  const files = {
    [WORKSPACE_MARKER]: `${problem.id}\n`,
    '.vscode/settings.json': workspaceSettings(marker, getPrefs().autoSave),
    ...built.files,
    [langDef.mainFile]: withHeader(built.header, restored ? stripSolution(langDef, problem.code) : built.solution),
    'PROBLEM.md': problemDoc(problem, question, langDef, langInfo, built, text),
    ...vscodeFiles(langDef, langInfo, text),
    ...projectFiles(langDef, langInfo),
  };
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }

  const ws = { problemId, lang: langId, dir, file: langDef.mainFile, marker, openedAt: new Date().toISOString() };
  store.setSetting('workspace', ws);
  store.setSetting('last_lang', langId);
  store.startTimer(problemId);
  launchVsCode(dir, langDef.mainFile);
  return { workspace: describe(ws), warnings, restored: Boolean(restored) };
}

function readActiveCode(ws = getActive()) {
  if (!ws) return null;
  try {
    const raw = fs.readFileSync(path.join(ws.dir, ws.file), 'utf8');
    const langDef = getLanguage(ws.lang);
    return langDef ? stripSolution(langDef, raw) : raw;
  } catch {
    return null;
  }
}

const WINDOW_WARNINGS = { error: 'close_window_error', permission: 'close_permission_mac', tool: 'close_tool_linux' };

async function closeWorkspace({ save = true, force = false } = {}) {
  const ws = getActive();
  if (!ws) return { closed: false, warnings: [{ key: 'no_workspace' }] };
  const warnings = [];
  const prefs = getPrefs();
  let windowResult = 'skipped';
  if (prefs.autoCloseVsCode && ws.marker) {
    windowResult = await closeVsCodeWindow(ws.marker, { dirtyWaitMs: prefs.autoSave ? 2500 : 0 });
    if (!force && windowResult === 'dirty') throw fail(409, prefs.autoSave ? 'close_dirty_autosave' : 'close_dirty');
    if (!force && windowResult === 'timeout') throw fail(409, 'close_timeout');
    if (WINDOW_WARNINGS[windowResult]) warnings.push({ key: WINDOW_WARNINGS[windowResult] });
  }
  let saved = false;
  if (save) {
    const code = readActiveCode(ws);
    if (code === null) warnings.push({ key: 'close_file_missing' });
    else if (store.getProblem(ws.problemId)) {
      store.saveCode(ws.problemId, code, ws.lang);
      saved = true;
    }
  }
  try {
    if (!isInsideRoot(ws.dir)) throw new Error('unsafe');
    fs.rmSync(ws.dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
  } catch {
    warnings.push({ key: 'close_dir_locked' });
  }
  store.setSetting('workspace', null);
  return { closed: true, saved, warnings, problemId: ws.problemId, windowClosed: windowResult === 'closed' };
}

function cleanupOrphans() {
  if (!fs.existsSync(ROOT)) return;
  const active = getActive();
  for (const name of fs.readdirSync(ROOT)) {
    const full = path.join(ROOT, name);
    if (active && path.resolve(full) === path.resolve(active.dir)) continue;
    try {
      if (!isInsideRoot(full) || !fs.statSync(full).isDirectory() || !fs.existsSync(path.join(full, WORKSPACE_MARKER))) continue;
      fs.rmSync(full, { recursive: true, force: true });
    } catch {}
  }
}

function startCleanupLoop(intervalMs = 20000) {
  const timer = setInterval(cleanupOrphans, intervalMs);
  timer.unref();
  return timer;
}

module.exports = {
  openWorkspace,
  closeWorkspace,
  readActiveCode,
  getActive,
  describe,
  cleanupOrphans,
  startCleanupLoop,
  getPrefs,
  applyAutoSaveToActive,
  detectWindowSupport,
  ROOT,
};
