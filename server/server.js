const fs = require('fs');
const path = require('path');
const express = require('express');
const store = require('./db');
const { backupDb } = require('./backup');
const { searchProblems } = require('./leetcode');
const { detectAll } = require('./languages');
const workspace = require('./workspace');
const { t, requestLang, translateItem } = require('./i18n');

const { port: PORT, host: HOST } = require('./config');
const DIST = path.join(__dirname, '..', 'client', 'dist');

const app = express();
app.use(express.json({ limit: '10mb' }));

function consoleLang() {
  return store.getSetting('ui_lang', null) || 'tr';
}

async function backupWithLog(reasonKey) {
  const lang = consoleLang();
  const reason = t(lang, reasonKey);
  try {
    const file = await backupDb(store.db);
    console.log(t(lang, 'log_backup', { reason, file: path.relative(process.cwd(), file) }));
    return file;
  } catch (err) {
    console.error(t(lang, 'log_backup_failed', { reason, message: err.message }));
    throw err;
  }
}

function isPositiveInt(v) {
  return Number.isInteger(v) && v > 0;
}

function cleanNewProblem(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) return { error: { key: 'title_required' } };
  let lc_number = body.lc_number ?? null;
  if (lc_number !== null) {
    lc_number = Number(lc_number);
    if (!isPositiveInt(lc_number)) return { error: { key: 'number_invalid' } };
  }
  const difficulty = store.DIFFICULTIES.includes(body.difficulty) ? body.difficulty : null;
  let url = null;
  if (body.url !== undefined && body.url !== null && body.url !== '') {
    url = normalizeLeetCodeUrl(body.url);
    if (!url) return { error: { key: 'url_invalid' } };
  }
  return { value: { title, lc_number, difficulty, url } };
}

const LEETCODE_URL = /^https?:\/\/(?:www\.)?leetcode\.(?:com|cn)\/problems\/([a-z0-9-]+)(?:[/?#].*)?$/i;

function normalizeLeetCodeUrl(raw) {
  if (typeof raw !== 'string') return null;
  const m = LEETCODE_URL.exec(raw.trim());
  return m ? `https://leetcode.com/problems/${m[1].toLowerCase()}/` : null;
}

function sendError(req, res, status, key, params) {
  res.status(status).json({ error: t(requestLang(req), key, params) });
}

function sendThrown(req, res, err) {
  if (!err.status) console.error(err);
  const lang = requestLang(req);
  const message = err.key ? t(lang, err.key, err.params) : t(lang, 'server_error', { message: err.message });
  res.status(err.status || 500).json(err.key ? { error: message, code: err.key } : { error: message });
}

app.get('/api/problems', (req, res) => {
  res.json(store.listProblems());
});

app.post('/api/problems', (req, res) => {
  const { error, value } = cleanNewProblem(req.body || {});
  if (error) return sendError(req, res, 400, error.key, error.params);
  if (value.lc_number !== null) {
    const dup = store.findByNumber(value.lc_number);
    if (dup) return sendError(req, res, 409, 'duplicate', { number: value.lc_number, title: dup.title });
  }
  res.status(201).json(store.createProblem(value));
});

app.patch('/api/problems/:id', (req, res) => {
  const id = Number(req.params.id);
  const current = store.getProblem(id);
  if (!current) return sendError(req, res, 404, 'not_found');
  const { status, minutes, position } = req.body || {};
  const changes = {};
  if (status !== undefined) {
    if (!store.STATUSES.includes(status)) return sendError(req, res, 400, 'invalid_status');
    changes.status = status;
  }
  if (minutes !== undefined) {
    if (minutes !== null && !isPositiveInt(minutes)) return sendError(req, res, 400, 'minutes_invalid');
    changes.minutes = minutes;
  }
  if (position !== undefined) {
    if (!Number.isInteger(position) || position < 0) return sendError(req, res, 400, 'invalid_position');
    changes.position = position;
  }
  const finalStatus = changes.status ?? current.status;
  const finalMinutes = changes.minutes !== undefined ? changes.minutes : current.minutes;
  if (finalStatus !== 'backlog' && !isPositiveInt(finalMinutes)) return sendError(req, res, 400, 'minutes_required');
  res.json(store.updateProblem(id, changes));
});

app.delete('/api/problems/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (workspace.getActive()?.problemId === id) await workspace.closeWorkspace({ save: false, force: true });
  if (!store.deleteProblem(id)) return sendError(req, res, 404, 'not_found');
  res.status(204).end();
});

app.get('/api/leetcode/search', async (req, res) => {
  const q = String(req.query.q || '');
  const { source, results } = await searchProblems(q, 10);
  res.set('X-Search-Source', source).json(results);
});

app.get('/api/export', (req, res) => {
  const d = new Date().toISOString().slice(0, 10);
  const payload = { app: 'leetcode-tracker', version: 1, exported_at: new Date().toISOString(), problems: store.listProblems() };
  res.set('Content-Disposition', `attachment; filename="leetcode-tracker-${d}.json"`);
  res.type('application/json').send(JSON.stringify(payload, null, 2));
});

function cleanImport(body) {
  const items = Array.isArray(body) ? body : body && Array.isArray(body.problems) ? body.problems : null;
  if (!items) return { error: { key: 'import_shape' } };
  const seen = new Set();
  const out = [];
  const rowError = (i, key, params) => ({ error: { key: 'import_row', params: { row: i + 1 }, inner: { key, params } } });
  for (const [i, raw] of items.entries()) {
    const { error, value } = cleanNewProblem(raw || {});
    if (error) return rowError(i, error.key, error.params);
    if (value.lc_number !== null) {
      if (seen.has(value.lc_number)) return rowError(i, 'import_dup', { number: value.lc_number });
      seen.add(value.lc_number);
    }
    const status = store.STATUSES.includes(raw.status) ? raw.status : 'backlog';
    const minutes = status === 'backlog' ? null : raw.minutes;
    if (status !== 'backlog' && !isPositiveInt(minutes)) return rowError(i, 'minutes_invalid');
    out.push({
      ...value,
      status,
      minutes,
      position: Number.isInteger(raw.position) ? raw.position : i,
      code: typeof raw.code === 'string' ? raw.code : null,
      code_lang: typeof raw.code === 'string' && typeof raw.code_lang === 'string' ? raw.code_lang : null,
      created_at: typeof raw.created_at === 'string' ? raw.created_at : null,
      updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : null,
    });
  }
  return { value: out };
}

app.post('/api/import', async (req, res) => {
  if (workspace.getActive()) return sendError(req, res, 409, 'import_ws_open');
  const { error, value } = cleanImport(req.body);
  if (error) {
    const lang = requestLang(req);
    const params = error.inner ? { ...error.params, message: t(lang, error.inner.key, error.inner.params) } : error.params;
    return sendError(req, res, 400, error.key, params);
  }
  try {
    await backupWithLog('reason_import');
  } catch (err) {
    return sendError(req, res, 500, 'import_backup_failed', { message: err.message });
  }
  const count = store.replaceAll(value);
  res.json({ imported: count, problems: store.listProblems() });
});

app.get('/api/languages', async (req, res) => {
  const lang = requestLang(req);
  const info = await detectAll(req.query.refresh === '1');
  res.json({
    vscode: info.vscode,
    languages: info.languages.map(l => ({
      ...l,
      installHint: l.installHint ? translateItem(lang, l.installHint) : null,
      extensionHint: l.extensionHint ? translateItem(lang, l.extensionHint) : null,
    })),
  });
});

app.get('/api/workspace', (req, res) => {
  res.json(workspace.describe(workspace.getActive()));
});

app.post('/api/problems/:id/workspace', async (req, res) => {
  const lang = req.body?.lang;
  if (typeof lang !== 'string') return sendError(req, res, 400, 'lang_required');
  try {
    const result = await workspace.openWorkspace(Number(req.params.id), lang, { confirmPremium: req.body?.confirmPremium === true });
    res.json({ ...result, warnings: result.warnings.map(w => translateItem(requestLang(req), w)) });
  } catch (err) {
    sendThrown(req, res, err);
  }
});

app.delete('/api/workspace', async (req, res) => {
  try {
    const result = await workspace.closeWorkspace({ save: true });
    if (!result.closed) return sendError(req, res, 404, 'no_workspace');
    res.json({ ...result, warnings: result.warnings.map(w => translateItem(requestLang(req), w)) });
  } catch (err) {
    sendThrown(req, res, err);
  }
});

app.get('/api/problems/:id/code', (req, res) => {
  const id = Number(req.params.id);
  const problem = store.getProblem(id);
  if (!problem) return sendError(req, res, 404, 'not_found');
  const active = workspace.getActive();
  if (active?.problemId === id) {
    const live = workspace.readActiveCode(active);
    if (live !== null) return res.json({ code: live, lang: active.lang, live: true });
  }
  res.json({ code: problem.code, lang: problem.code_lang, live: false });
});

function prefsFor(req) {
  const prefs = workspace.getPrefs();
  const lang = requestLang(req);
  return { ...prefs, autoCloseNote: prefs.autoCloseNote ? t(lang, prefs.autoCloseNote) : '' };
}

app.get('/api/settings', (req, res) => {
  res.json(prefsFor(req));
});

app.patch('/api/settings', (req, res) => {
  const body = req.body || {};
  if (typeof body.confirmCloseWorkspace === 'boolean') store.setSetting('confirm_close_workspace', body.confirmCloseWorkspace);
  if (typeof body.autoCloseVsCode === 'boolean') store.setSetting('auto_close_vscode', body.autoCloseVsCode);
  if (body.uiLang === 'tr' || body.uiLang === 'en') store.setSetting('ui_lang', body.uiLang);
  if (body.fileLang === 'tr' || body.fileLang === 'en') store.setSetting('file_lang', body.fileLang);
  if (typeof body.autoSave === 'boolean') {
    store.setSetting('auto_save', body.autoSave);
    workspace.applyAutoSaveToActive();
  }
  res.json(prefsFor(req));
});

app.use('/api', (req, res) => sendError(req, res, 404, 'api_not_found'));

app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === 'entity.parse.failed') return sendError(req, res, 400, 'invalid_json');
  sendError(req, res, err.status || 500, 'server_error', { message: err.message });
});

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

let server;
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\n' + t(consoleLang(), 'log_shutdown', { signal }));
  try {
    await backupWithLog('reason_close');
  } catch {}
  store.db.close();
  if (server) server.close();
  process.exit(0);
}

['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'].forEach(sig => process.on(sig, () => shutdown(sig)));

async function start() {
  try {
    await backupWithLog('reason_open');
  } catch {}
  workspace.cleanupOrphans();
  workspace.startCleanupLoop();
  detectAll().catch(err => console.error(err.message));
  await workspace.detectWindowSupport();
  server = app.listen(PORT, HOST, () => console.log(t(consoleLang(), 'log_running', { port: PORT })));
}

start();
