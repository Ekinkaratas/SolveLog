const { exec } = require('child_process');

const IS_WIN = process.platform === 'win32';
const EXE = IS_WIN ? 'solution.exe' : './solution';

const LANGUAGES = [
  {
    id: 'python',
    label: 'Python',
    slug: 'python3',
    mainFile: 'solution.py',
    probes: [
      { cmd: 'python3 --version', match: /Python 3/, runner: 'python3' },
      { cmd: 'python --version', match: /Python 3/, runner: 'python' },
      { cmd: 'py -3 --version', match: /Python 3/, runner: 'py -3' },
    ],
    run: r => `${r} tests.py`,
    debug: { type: 'debugpy', program: 'tests.py' },
    extensions: ['ms-python.python'],
    extensionLabel: 'Python (ms-python.python)',
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    slug: 'javascript',
    mainFile: 'solution.js',
    probes: [{ cmd: 'node --version', match: /^v\d+/, runner: 'node' }],
    run: r => `${r} tests.js`,
    debug: { type: 'node', program: 'tests.js' },
    extensions: [],
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    slug: 'typescript',
    mainFile: 'solution.ts',
    probes: [{ cmd: 'node --version', match: /^v(2[4-9]|[3-9]\d)\.|^v23\.([2-9]|\d\d)\.|^v22\.(1[8-9]|[2-9]\d)\./, runner: 'node' }],
    run: r => `${r} --disable-warning=ExperimentalWarning tests.ts`,
    debug: { type: 'node', program: 'tests.ts', runtimeArgs: ['--disable-warning=ExperimentalWarning'] },
    extensions: [],
  },
  {
    id: 'java',
    label: 'Java',
    slug: 'java',
    mainFile: 'Solution.java',
    probes: [{ cmd: 'javac -version', match: /javac (1[1-9]|[2-9]\d)/, runner: 'java', also: 'java -version' }],
    run: () => 'javac -d out *.java && java -cp out Main',
    extensions: ['redhat.java', 'vscjava.vscode-java-pack'],
    extensionLabel: 'Extension Pack for Java (vscjava.vscode-java-pack)',
  },
  {
    id: 'csharp',
    label: 'C#',
    slug: 'csharp',
    mainFile: 'Solution.cs',
    probes: [{ cmd: 'dotnet --list-sdks', match: /^\d+\.\d+\.\d+/m, runner: 'dotnet' }],
    run: r => `${r} run`,
    extensions: ['ms-dotnettools.csdevkit', 'ms-dotnettools.csharp'],
    extensionLabel: 'C# Dev Kit (ms-dotnettools.csdevkit)',
  },
  {
    id: 'cpp',
    label: 'C++',
    slug: 'cpp',
    mainFile: 'solution.cpp',
    probes: [
      { cmd: 'g++ --version', match: /\d+\.\d+/, runner: 'g++' },
      { cmd: 'clang++ --version', match: /clang/, runner: 'clang++' },
    ],
    run: r => `${r} -std=c++17 -O2 -o ${EXE} main.cpp && ${EXE}`,
    extensions: ['ms-vscode.cpptools'],
    extensionLabel: 'C/C++ (ms-vscode.cpptools)',
  },
  {
    id: 'go',
    label: 'Go',
    slug: 'golang',
    mainFile: 'solution.go',
    probes: [{ cmd: 'go version', match: /go\d/, runner: 'go' }],
    run: r => `${r} run .`,
    extensions: ['golang.go'],
    extensionLabel: 'Go (golang.go)',
  },
  {
    id: 'rust',
    label: 'Rust',
    slug: 'rust',
    mainFile: 'solution.rs',
    probes: [{ cmd: 'rustc --version', match: /rustc \d/, runner: 'rustc' }],
    run: r => `${r} -O -o ${EXE} main.rs && ${EXE}`,
    extensions: ['rust-lang.rust-analyzer'],
    extensionLabel: 'rust-analyzer (rust-lang.rust-analyzer)',
  },
];

let cache = null;

function probe(cmd) {
  return new Promise(resolve => {
    exec(cmd, { timeout: 15000, windowsHide: true }, (err, stdout, stderr) => {
      resolve({ ok: !err, out: `${stdout || ''}${stderr || ''}` });
    });
  });
}

async function detectLanguage(lang) {
  for (const p of lang.probes) {
    const res = await probe(p.cmd);
    if (!res.ok || !p.match.test(res.out)) continue;
    if (p.also && !(await probe(p.also)).ok) continue;
    const info = { runner: p.runner, version: res.out.trim().split(/\r?\n/)[0] };
    if (lang.id === 'csharp') {
      const majors = [...res.out.matchAll(/^(\d+)\.\d+\.\d+/gm)].map(m => Number(m[1]));
      info.dotnetMajor = Math.max(...majors);
    }
    return info;
  }
  return null;
}

async function detectVsCode() {
  const res = await probe('code --list-extensions');
  if (!res.ok) return { available: false, extensions: new Set() };
  return { available: true, extensions: new Set(res.out.split(/\r?\n/).map(s => s.trim().toLowerCase()).filter(Boolean)) };
}

async function detectAll(refresh = false) {
  if (cache && !refresh) return cache;
  const [vscode, ...found] = await Promise.all([detectVsCode(), ...LANGUAGES.map(detectLanguage)]);
  const languages = LANGUAGES.map((lang, i) => {
    const info = found[i];
    const hasExtension = !lang.extensions.length || lang.extensions.some(e => vscode.extensions.has(e));
    const extensionMissing = vscode.available && !hasExtension;
    return {
      id: lang.id,
      label: lang.label,
      available: Boolean(info),
      version: info?.version || null,
      runner: info?.runner || null,
      dotnetMajor: info?.dotnetMajor || null,
      installHint: info ? null : { key: `install_${lang.id}` },
      extensionMissing,
      extensionHint: extensionMissing ? { key: 'extension_missing', params: { lang: lang.label, extension: lang.extensionLabel } } : null,
    };
  });
  cache = { vscode: vscode.available, languages };
  return cache;
}

function getLanguage(id) {
  return LANGUAGES.find(l => l.id === id) || null;
}

module.exports = { LANGUAGES, detectAll, getLanguage, IS_WIN };
