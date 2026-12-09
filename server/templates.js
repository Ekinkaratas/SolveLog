const ENTITIES = { '&quot;': '"', '&lt;': '<', '&gt;': '>', '&amp;': '&', '&#39;': "'", '&nbsp;': ' ' };

const LABELS = {
  tr: {
    reasons: {
      manual: "Bu problemin LeetCode'da özel bir değerlendiricisi var; girdiler gerçek tipleriyle verilmediği için otomatik test üretilmez.",
      jsOnly: "Bu problem JavaScript'e özel (30 Days of JavaScript); LeetCode'un verdiği örnek verisi güvenilir olmadığı için otomatik test üretilmez.",
      sql: 'Bu bir veritabanı/kabuk sorusu; otomatik test üretilmez.',
      noData: 'Problemin LeetCode verisi alınamadı; otomatik test üretilmez.',
      premium: "Bu problem LeetCode Premium; uygulama LeetCode'a hesapsız bağlandığı için örnekleri alamaz, otomatik test üretilmez.",
      parse: 'Örnekler beklenen biçimde okunamadı; otomatik test üretilmez.',
      types: 'Bu problemdeki bir tip bu dilde otomatik teste çevrilemiyor; örnekler yorum olarak eklendi.',
      lang: 'Bu dilde otomatik test üretilmiyor; örnekler main içinde yorum olarak duruyor.',
      unknownType: t => `Bu problem LeetCode'a özel "${t}" tipini kullandığı için otomatik test üretilmez.`,
    },
    tests: 'Ornek testler (otomatik uretildi, calistirmak icin: Ctrl+Shift+B veya F5)',
    noTest: 'Otomatik test yok',
    example: 'Ornek',
    input: 'Ornek girdi',
    expected: 'beklenen',
    output: 'cikti',
    ok: 'OK    ',
    diff: 'FARKLI',
    unknown: '?     ',
    seeDoc: 'nedeni bu dosyanin basinda ve PROBLEM.md icinde yaziyor',
  },
  en: {
    reasons: {
      manual: 'This problem uses a custom judge on LeetCode; its inputs are not given with their real types, so no automatic tests are generated.',
      jsOnly: "This problem is JavaScript-only (30 Days of JavaScript); LeetCode's example data is not reliable, so no automatic tests are generated.",
      sql: 'This is a database/shell problem; no automatic tests are generated.',
      noData: 'The problem data could not be fetched from LeetCode; no automatic tests are generated.',
      premium: 'This is a LeetCode Premium problem; the app connects to LeetCode without an account, so it cannot fetch the examples and no automatic tests are generated.',
      parse: 'The examples could not be read in the expected format; no automatic tests are generated.',
      types: 'A type in this problem cannot be turned into a test in this language; the examples were added as comments.',
      lang: 'No automatic tests are generated for this language; the examples are kept as comments in main.',
      unknownType: t => `This problem uses the LeetCode-specific type "${t}", so no automatic tests are generated.`,
    },
    tests: 'Example tests (auto-generated, run with Ctrl+Shift+B or F5)',
    noTest: 'No automatic tests',
    example: 'Example',
    input: 'Example input',
    expected: 'expected',
    output: 'output',
    ok: 'OK       ',
    diff: 'DIFFERENT',
    unknown: '?        ',
    seeDoc: 'the reason is written at the top of this file and in PROBLEM.md',
  },
};

function labels(lang) {
  return LABELS[lang === 'en' ? 'en' : 'tr'];
}

function htmlToText(html) {
  return String(html || '')
    .replace(/<\/(p|div|li|pre|h\d)>|<br\s*\/?>|<(p|li|pre|div)(\s[^>]*)?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;|&lt;|&gt;|&amp;|&#39;|&nbsp;/g, m => ENTITIES[m]);
}

function tryJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function parseOutputs(content) {
  return [...htmlToText(content).matchAll(/(?:^|\n)[ \t]*Output[ \t]*\n?[ \t]*:?[ \t]*(?:\n[ \t]*)*([^\n]+)/g)].map(m =>
    m[1].trim().replace(/^(Output\s*:?\s*)+/, '').trim()
  );
}

function expectedList(content, count) {
  let outputs = parseOutputs(content).map(o => {
    const v = tryJson(o);
    return v === undefined ? null : JSON.stringify(v);
  });
  if (outputs.length > count) outputs = outputs.filter((o, i) => i === 0 || o === null || o !== outputs[i - 1]);
  return Array.from({ length: count }, (_, i) => (outputs.length === count ? outputs[i] : null));
}

function none(reason, question) {
  return { kind: 'none', reason, raw: String(question?.exampleTestcases || '').split('\n').filter(Boolean) };
}

function parseQuestion(question, lang = 'tr') {
  const R = labels(lang).reasons;
  const meta = tryJson(question?.metaData || '');
  if (question?.isPaidOnly && !meta) return none(R.premium, question);
  if (!question || !meta) return none(R.noData, question);
  const snippets = (question.codeSnippets || []).map(s => s.langSlug);
  if (meta.mysql || meta.database || meta.shell || meta.pythondata) return none(R.sql, question);
  if (snippets.length && !snippets.includes('python3') && snippets.includes('javascript')) return none(R.jsOnly, question);
  if (meta.manual) return none(R.manual, question);
  const lines = String(question.exampleTestcases || '').split('\n').filter(l => l.length > 0);
  if (meta.classname) return parseDesign(question, meta, lines, R);
  if (!Array.isArray(meta.params) || !meta.name) return none(R.parse, question);
  const params = meta.params.filter(p => !p.lang).map(p => ({ name: p.name, type: p.type }));
  if (!params.length || !lines.length || lines.length % params.length) return none(R.parse, question);
  const inputs = [];
  for (let i = 0; i < lines.length; i += params.length) {
    const args = lines.slice(i, i + params.length).map(tryJson);
    if (args.some(a => a === undefined)) return none(R.parse, question);
    inputs.push(args);
  }
  const expected = expectedList(question.content, inputs.length);
  const ret = meta.return?.type || 'void';
  const outIndex = ret === 'void' ? meta.output?.paramindex ?? 0 : null;
  const unknown = [...params.map(p => p.type), ret].find(t => t !== 'void' && !parseType(t));
  if (unknown) return none(R.unknownType(unknown), question);
  return { kind: 'function', name: String(meta.name).trim(), params, ret, outIndex, cases: inputs.map((args, i) => ({ args, expected: expected[i] })) };
}

function parseDesign(question, meta, lines, R) {
  if (!lines.length || lines.length % 2) return none(R.parse, question);
  const methods = {};
  for (const m of meta.methods || []) methods[String(m.name).trim()] = { params: (m.params || []).filter(p => !p.lang).map(p => p.type), ret: m.return?.type || 'void' };
  const ctor = (meta.constructor?.params || []).filter(p => !p.lang).map(p => p.type);
  const className = String(meta.classname).trim();
  const cases = [];
  for (let i = 0; i < lines.length; i += 2) {
    const calls = tryJson(lines[i]);
    const args = tryJson(lines[i + 1]);
    if (!Array.isArray(calls) || !Array.isArray(args) || calls.length !== args.length || calls[0] !== className) return none(R.parse, question);
    if (calls.slice(1).some(c => !methods[c])) return none(R.parse, question);
    cases.push({ calls, args });
  }
  const unknown = [...ctor, ...Object.values(methods).flatMap(m => [...m.params, m.ret])].find(t => t !== 'void' && !parseType(t));
  if (unknown) return none(R.unknownType(unknown), question);
  const expected = expectedList(question.content, cases.length).map((e, i) => (e && tryJson(e).length === cases[i].calls.length ? e : null));
  return { kind: 'design', className, ctor, methods, cases: cases.map((c, i) => ({ ...c, expected: expected[i] })) };
}

function parseType(t) {
  const s = String(t).trim();
  if (s.endsWith('[]')) {
    const of = parseType(s.slice(0, -2));
    return of && { kind: 'array', of };
  }
  const m = /^list<(.+)>$/i.exec(s);
  if (m) {
    const of = parseType(m[1]);
    return of && { kind: 'list', of };
  }
  if (s === 'ListNode' || s === 'TreeNode') return { kind: 'node', name: s };
  const prim = s.toLowerCase();
  return ['integer', 'long', 'double', 'boolean', 'string', 'character'].includes(prim) ? { kind: 'prim', name: prim } : null;
}

function charLiteral(c) {
  const ch = String(c);
  if (ch === "'") return "'\\''";
  if (ch === '\\') return "'\\\\'";
  return `'${ch}'`;
}

function doubleLiteral(n) {
  const s = String(n);
  return /[.eE]/.test(s) ? s : `${s}.0`;
}

const JAVA_PRIM = { integer: 'int', long: 'long', double: 'double', boolean: 'boolean', string: 'String', character: 'char' };
const JAVA_BOX = { integer: 'Integer', long: 'Long', double: 'Double', boolean: 'Boolean', string: 'String', character: 'Character' };
const CS_PRIM = { integer: 'int', long: 'long', double: 'double', boolean: 'bool', string: 'string', character: 'char' };

function primLiteral(name, v) {
  if (v === null) return 'null';
  if (name === 'string') return JSON.stringify(String(v));
  if (name === 'character') return charLiteral(v);
  if (name === 'double') return doubleLiteral(v);
  if (name === 'long') return `${v}L`;
  return String(v);
}

function javaType(t, boxed = false) {
  if (t.kind === 'prim') return (boxed ? JAVA_BOX : JAVA_PRIM)[t.name];
  if (t.kind === 'node') return t.name;
  if (t.kind === 'array') return `${javaType(t.of)}[]`;
  return `List<${javaType(t.of, true)}>`;
}

function javaLiteral(t, v, nested = false) {
  if (t.kind === 'prim') return primLiteral(t.name, v);
  if (t.kind === 'node') {
    if (t.name === 'ListNode') return `buildList(new int[]{${(v || []).join(', ')}})`;
    return `buildTree(new Integer[]{${(v || []).map(x => (x === null ? 'null' : x)).join(', ')}})`;
  }
  if (t.kind === 'array') {
    const inner = v.map(x => javaLiteral(t.of, x, true)).join(', ');
    return nested ? `{${inner}}` : `new ${javaType(t)}{${inner}}`;
  }
  const items = v.map(x => javaLiteral(t.of, x, false)).join(', ');
  return `new ArrayList<${javaType(t.of, true)}>(Arrays.asList(${items}))`;
}

function csType(t) {
  if (t.kind === 'prim') return CS_PRIM[t.name];
  if (t.kind === 'node') return t.name;
  if (t.kind === 'array') return `${csType(t.of)}[]`;
  return `IList<${csType(t.of)}>`;
}

function csLiteral(t, v) {
  if (t.kind === 'prim') return primLiteral(t.name, v);
  if (t.kind === 'node') {
    if (t.name === 'ListNode') return `BuildList(new int[] { ${(v || []).join(', ')} })`;
    return `BuildTree(new int?[] { ${(v || []).map(x => (x === null ? 'null' : x)).join(', ')} })`;
  }
  const items = v.map(x => csLiteral(t.of, x)).join(', ');
  if (t.kind === 'array') return `new ${csType(t.of)}[] { ${items} }`;
  return `new List<${csType(t.of)}> { ${items} }`;
}

function exampleLines(ex, L) {
  if (!ex) return [];
  if (ex.kind === 'function') {
    return ex.cases.map((c, i) => {
      const args = ex.params.map((p, j) => `${p.name} = ${JSON.stringify(c.args[j])}`).join(', ');
      return `${L.example} ${i + 1}: ${args}${c.expected ? `  ->  ${L.expected}: ${c.expected}` : ''}`;
    });
  }
  if (ex.kind === 'design') {
    return ex.cases.map((c, i) => `${L.example} ${i + 1}: ${JSON.stringify(c.calls)} ${JSON.stringify(c.args)}${c.expected ? `  ->  ${L.expected}: ${c.expected}` : ''}`);
  }
  return ex.raw.map(l => `${L.input}: ${l}`);
}

function usesNodes(snippet, ex) {
  const text = `${snippet} ${ex && ex.kind !== 'none' ? JSON.stringify(ex) : ''}`;
  return { list: /\bListNode\b/.test(text), tree: /\bTreeNode\b/.test(text) };
}

function allTypes(ex) {
  if (ex.kind === 'function') return [...ex.params.map(p => p.type), ex.ret].filter(t => t !== 'void');
  return [...ex.ctor, ...Object.values(ex.methods).flatMap(m => [...m.params, m.ret])].filter(t => t !== 'void');
}

const PY_TYPING = 'from typing import Any, Callable, DefaultDict, Deque, Dict, FrozenSet, Iterable, Iterator, List, Optional, Set, Tuple, Union';

function pyTypesFile(nodes) {
  const parts = [PY_TYPING, ''];
  if (nodes.list) parts.push('', 'class ListNode:', '    def __init__(self, val=0, next=None):', '        self.val = val', '        self.next = next', '');
  if (nodes.tree)
    parts.push('', 'class TreeNode:', '    def __init__(self, val=0, left=None, right=None):', '        self.val = val', '        self.left = left', '        self.right = right', '');
  return parts.join('\n');
}

function pyHelpers(L, nodes) {
  const any = nodes.list || nodes.tree;
  const inner = any
    ? `

def _inner_type(t: str) -> Any:
    if t.endswith("[]"):
        return t[:-2]
    if t.startswith("list<") and t.endswith(">"):
        return t[5:-1]
    return None
`
    : '';
  const listIn = nodes.list
    ? `    if t == "ListNode":
        head = None
        for x in reversed(v):
            head = ListNode(x, head)
        return head
`
    : '';
  const treeIn = nodes.tree
    ? `    if t == "TreeNode":
        if not v or v[0] is None:
            return None
        root = TreeNode(v[0])
        queue, i = [root], 1
        while queue and i < len(v):
            node = queue.pop(0)
            if i < len(v) and v[i] is not None:
                node.left = TreeNode(v[i])
                queue.append(node.left)
            i += 1
            if i < len(v) and v[i] is not None:
                node.right = TreeNode(v[i])
                queue.append(node.right)
            i += 1
        return root
`
    : '';
  const listOut = nodes.list
    ? `    if t == "ListNode":
        out = []
        while v:
            out.append(v.val)
            v = v.next
        return out
`
    : '';
  const treeOut = nodes.tree
    ? `    if t == "TreeNode":
        out, queue = [], [v]
        while queue:
            node = queue.pop(0)
            out.append(node.val if node else None)
            if node:
                queue += [node.left, node.right]
        while out and out[-1] is None:
            out.pop()
        return out
`
    : '';
  const innerIn = any
    ? `    inner = _inner_type(t)
    if inner and "Node" in inner and isinstance(v, list):
        return [_to_input(x, inner) for x in v]
`
    : '';
  const innerOut = any
    ? `    inner = _inner_type(t)
    if inner and "Node" in inner and isinstance(v, list):
        return [_to_output(x, inner) for x in v]
`
    : '';
  return `${inner}

def _to_input(v: Any, t: str) -> Any:
    if v is None:
        return None
${listIn}${treeIn}${innerIn}    return v


def _to_output(v: Any, t: str) -> Any:
${listOut}${treeOut}${innerOut}    return v


def _report(i, result, expected):
    text = json.dumps(result, separators=(",", ":"))
    if expected is None:
        print(f"Test {i}: ${L.unknown} ${L.output}={text}")
    else:
        status = "${L.ok}" if json.loads(expected) == result else "${L.diff}"
        print(f"Test {i}: {status} ${L.output}={text}  ${L.expected}={expected}")
`;
}

function jsHelpers(typed, L, nodes) {
  const a = typed ? ': any' : '';
  const any = nodes.list || nodes.tree;
  const inner = any
    ? `
function _innerType(t${a})${a} {
    if (t.endsWith('[]')) return t.slice(0, -2);
    const m = /^list<(.+)>$/.exec(t);
    return m ? m[1] : null;
}
`
    : '';
  const listIn = nodes.list
    ? `    if (t === 'ListNode') {
        let head${a} = null;
        for (let i = v.length - 1; i >= 0; i--) head = new ListNode(v[i], head);
        return head;
    }
`
    : '';
  const treeIn = nodes.tree
    ? `    if (t === 'TreeNode') {
        if (!v.length || v[0] === null) return null;
        const root${a} = new TreeNode(v[0]);
        const queue${a} = [root];
        let i = 1;
        while (queue.length && i < v.length) {
            const node = queue.shift();
            if (i < v.length && v[i] !== null) { node.left = new TreeNode(v[i]); queue.push(node.left); }
            i++;
            if (i < v.length && v[i] !== null) { node.right = new TreeNode(v[i]); queue.push(node.right); }
            i++;
        }
        return root;
    }
`
    : '';
  const listOut = nodes.list
    ? `    if (t === 'ListNode') {
        const out${a} = [];
        while (v) { out.push(v.val); v = v.next; }
        return out;
    }
`
    : '';
  const treeOut = nodes.tree
    ? `    if (t === 'TreeNode') {
        const out${a} = [];
        const queue${a} = [v];
        while (queue.length) {
            const node = queue.shift();
            out.push(node ? node.val : null);
            if (node) queue.push(node.left, node.right);
        }
        while (out.length && out[out.length - 1] === null) out.pop();
        return out;
    }
`
    : '';
  const innerIn = any
    ? `    const inner = _innerType(t);
    if (inner && inner.includes('Node') && Array.isArray(v)) return v.map((x${a}) => _toInput(x, inner));
`
    : '';
  const innerOut = any
    ? `    const inner = _innerType(t);
    if (inner && inner.includes('Node') && Array.isArray(v)) return v.map((x${a}) => _toOutput(x, inner));
`
    : '';
  return `${inner}
function _toInput(v${a}, t${a})${a} {
    if (v === null) return null;
${listIn}${treeIn}${innerIn}    return v;
}

function _toOutput(v${a}, t${a})${a} {
${listOut}${treeOut}${innerOut}    return v === undefined ? null : v;
}

function _report(i${a}, result${a}, expected${a}) {
    const text = JSON.stringify(result);
    if (expected === null) console.log(\`Test \${i}: ${L.unknown} ${L.output}=\${text}\`);
    else console.log(\`Test \${i}: \${text === JSON.stringify(JSON.parse(expected)) ? '${L.ok}' : '${L.diff}'} ${L.output}=\${text}  ${L.expected}=\${expected}\`);
}
`;
}

function commentBlock(ex, prefix, L, indent = '') {
  const lines = [`${indent}${prefix} ---- ${L.noTest} ----`, `${indent}${prefix} ${ex.kind === 'none' ? ex.reason : L.reasons.types}`];
  exampleLines(ex, L).forEach(l => lines.push(`${indent}${prefix} ${l}`));
  return lines.join('\n');
}

function buildPython(snippet, ex, L, nodes) {
  const solution = snippet || 'class Solution:\n    pass\n';
  const any = nodes.list || nodes.tree;
  const files = any ? { 'lc_types.py': pyTypesFile(nodes) } : {};
  if (ex.kind === 'none') {
    files['tests.py'] = `${commentBlock(ex, '#', L)}\n\nprint(${JSON.stringify(`${L.noTest}: ${L.seeDoc}`)})\n`;
    return { solution, files };
  }
  const head = `import json\nfrom typing import Any\n${any ? 'from lc_types import *\n' : ''}from solution import *\n\n# ---- ${L.tests} ----`;
  if (ex.kind === 'function') {
    const types = ex.params.map(p => p.type);
    const outType = ex.ret === 'void' ? types[ex.outIndex] : ex.ret;
    const cases = ex.cases.map(c => `    (${JSON.stringify(JSON.stringify(c.args))}, ${c.expected === null ? 'None' : JSON.stringify(c.expected)}),`).join('\n');
    files['tests.py'] = `${head}
_TYPES = ${JSON.stringify(types)}
_OUT_TYPE = ${JSON.stringify(outType)}
_OUT_PARAM = ${ex.ret === 'void' ? ex.outIndex : 'None'}
_CASES = [
${cases}
]
${pyHelpers(L, nodes)}

if __name__ == "__main__":
    for i, (raw, expected) in enumerate(_CASES, 1):
        args = [_to_input(v, t) for v, t in zip(json.loads(raw), _TYPES)]
        result = getattr(Solution(), ${JSON.stringify(ex.name)})(*args)
        if _OUT_PARAM is not None:
            result = args[_OUT_PARAM]
        _report(i, _to_output(result, _OUT_TYPE), expected)
`;
    return { solution, files };
  }
  const methods = Object.fromEntries(Object.entries(ex.methods).map(([k, m]) => [k, [m.params, m.ret]]));
  const cases = ex.cases
    .map(c => `    (${JSON.stringify(JSON.stringify(c.calls))}, ${JSON.stringify(JSON.stringify(c.args))}, ${c.expected === null ? 'None' : JSON.stringify(c.expected)}),`)
    .join('\n');
  files['tests.py'] = `${head}
_CLASS_NAME = ${JSON.stringify(ex.className)}
_CTOR_TYPES = ${JSON.stringify(ex.ctor)}
_METHODS = json.loads(${JSON.stringify(JSON.stringify(methods))})
_CASES = [
${cases}
]
${pyHelpers(L, nodes)}

if __name__ == "__main__":
    for i, (calls, arguments, expected) in enumerate(_CASES, 1):
        obj, result = None, []
        for name, a in zip(json.loads(calls), json.loads(arguments)):
            if name == _CLASS_NAME:
                obj = ${ex.className}(*[_to_input(v, t) for v, t in zip(a, _CTOR_TYPES)])
                result.append(None)
            else:
                types, ret = _METHODS[name]
                r = getattr(obj, name)(*[_to_input(v, t) for v, t in zip(a, types)])
                result.append(None if ret == "void" else _to_output(r, ret))
        _report(i, result, expected)
`;
  return { solution, files };
}

function jsTypesFile(nodes) {
  const parts = [];
  if (nodes.list)
    parts.push(`class ListNode {
    constructor(val, next) {
        this.val = val === undefined ? 0 : val;
        this.next = next === undefined ? null : next;
    }
}
`);
  if (nodes.tree)
    parts.push(`class TreeNode {
    constructor(val, left, right) {
        this.val = val === undefined ? 0 : val;
        this.left = left === undefined ? null : left;
        this.right = right === undefined ? null : right;
    }
}
`);
  const names = [nodes.list && 'ListNode', nodes.tree && 'TreeNode'].filter(Boolean);
  parts.push(`module.exports = { ${names.join(', ')} };\n`);
  return parts.join('\n');
}

function tsDeclFile(nodes) {
  const parts = [];
  if (nodes.list)
    parts.push(`declare class ListNode {
    val: number;
    next: ListNode | null;
    constructor(val?: number, next?: ListNode | null);
}
`);
  if (nodes.tree)
    parts.push(`declare class TreeNode {
    val: number;
    left: TreeNode | null;
    right: TreeNode | null;
    constructor(val?: number, left?: TreeNode | null, right?: TreeNode | null);
}
`);
  return parts.join('\n');
}

const TS_CONFIG = JSON.stringify(
  {
    compilerOptions: { target: 'es2022', lib: ['es2022', 'dom'], strict: false, noEmit: true, types: [], skipLibCheck: true },
    include: ['*.ts'],
  },
  null,
  2
);

function buildJs(snippet, ex, typed, L, nodes) {
  const solution = snippet || '';
  const a = typed ? ': any' : '';
  const any = nodes.list || nodes.tree;
  const files = {};
  if (any) files['lc_types.js'] = jsTypesFile(nodes);
  if (typed) {
    if (any) files['lc_types.d.ts'] = tsDeclFile(nodes);
    files['tsconfig.json'] = TS_CONFIG;
  }
  const testName = typed ? 'tests.ts' : 'tests.js';
  const prelude = typed ? 'declare const require: any;\ndeclare const __dirname: string;\n\n' : '';
  if (ex.kind === 'none') {
    files[testName] = `${prelude}${commentBlock(ex, '//', L)}\n\nconsole.log(${JSON.stringify(`${L.noTest}: ${L.seeDoc}`)});\n`;
    return { solution, files };
  }
  const solutionFile = typed ? 'solution.ts' : 'solution.js';
  const g = typed ? '(globalThis as any)' : 'globalThis';
  const typeLines = any
    ? [`const _types${a} = require('./lc_types.js');`, ...(nodes.list ? [`${g}.ListNode = _types.ListNode;`] : []), ...(nodes.tree ? [`${g}.TreeNode = _types.TreeNode;`] : [])]
    : [];
  const load = typed
    ? `const _source${a} = require('module').stripTypeScriptTypes(fs.readFileSync(_file, 'utf8'));`
    : `const _source${a} = fs.readFileSync(_file, 'utf8');`;
  const loader = [
    `const fs${a} = require('fs');`,
    `const path${a} = require('path');`,
    `const vm${a} = require('vm');`,
    ...typeLines,
    `const _file${a} = path.join(__dirname, ${JSON.stringify(solutionFile)});`,
    load,
    'vm.runInThisContext(_source, { filename: _file });',
  ].join('\n');
  let body;
  if (ex.kind === 'function') {
    const types = ex.params.map(p => p.type);
    const outType = ex.ret === 'void' ? types[ex.outIndex] : ex.ret;
    const cases = ex.cases.map(c => `    [${JSON.stringify(JSON.stringify(c.args))}, ${c.expected === null ? 'null' : JSON.stringify(c.expected)}],`).join('\n');
    body = `const _target${a} = vm.runInThisContext(${JSON.stringify(ex.name)});
const _TYPES${a} = ${JSON.stringify(types)};
const _OUT_TYPE${a} = ${JSON.stringify(outType)};
const _OUT_PARAM${a} = ${ex.ret === 'void' ? ex.outIndex : 'null'};
const _CASES${a} = [
${cases}
];
${jsHelpers(typed, L, nodes)}
_CASES.forEach(([raw, expected]${a}, i${a}) => {
    const args = JSON.parse(raw).map((v${a}, j${a}) => _toInput(v, _TYPES[j]));
    let result = _target(...args);
    if (_OUT_PARAM !== null) result = args[_OUT_PARAM];
    _report(i + 1, _toOutput(result, _OUT_TYPE), expected);
});`;
  } else {
    const methods = Object.fromEntries(Object.entries(ex.methods).map(([k, m]) => [k, [m.params, m.ret]]));
    const cases = ex.cases
      .map(c => `    [${JSON.stringify(JSON.stringify(c.calls))}, ${JSON.stringify(JSON.stringify(c.args))}, ${c.expected === null ? 'null' : JSON.stringify(c.expected)}],`)
      .join('\n');
    body = `const _CLASS${a} = vm.runInThisContext(${JSON.stringify(ex.className)});
const _CTOR_TYPES${a} = ${JSON.stringify(ex.ctor)};
const _METHODS${a} = ${JSON.stringify(methods)};
const _CASES${a} = [
${cases}
];
${jsHelpers(typed, L, nodes)}
_CASES.forEach(([calls, argumentList, expected]${a}, i${a}) => {
    const names = JSON.parse(calls);
    const argsList = JSON.parse(argumentList);
    let obj${a} = null;
    const result${a} = [];
    names.forEach((name${a}, k${a}) => {
        if (k === 0) {
            obj = new _CLASS(...argsList[k].map((v${a}, j${a}) => _toInput(v, _CTOR_TYPES[j])));
            result.push(null);
            return;
        }
        const [types, ret] = _METHODS[name];
        const r = obj[name](...argsList[k].map((v${a}, j${a}) => _toInput(v, types[j])));
        result.push(ret === 'void' ? null : _toOutput(r, ret));
    });
    _report(i + 1, result, expected);
});`;
  }
  const code = `// ---- ${L.tests} ----\n${loader}\n${body}`;
  files[testName] = typed ? `${prelude}(() => {\n${code}\n})();\n` : `${code}\n`;
  return { solution, files };
}

function javaNodeParts(nodes) {
  const helpers = [];
  const branches = [];
  if (nodes.list) {
    helpers.push(
      '',
      '    static ListNode buildList(int[] a) {',
      '        ListNode head = null;',
      '        for (int i = a.length - 1; i >= 0; i--) head = new ListNode(a[i], head);',
      '        return head;',
      '    }'
    );
    branches.push(
      '        if (o instanceof ListNode) {',
      '            List<Object> v = new ArrayList<>();',
      '            for (ListNode n = (ListNode) o; n != null; n = n.next) v.add(n.val);',
      '            return toJson(v);',
      '        }'
    );
  }
  if (nodes.tree) {
    helpers.push(
      '',
      '    static TreeNode buildTree(Integer[] a) {',
      '        if (a.length == 0 || a[0] == null) return null;',
      '        TreeNode root = new TreeNode(a[0]);',
      '        java.util.ArrayDeque<TreeNode> queue = new java.util.ArrayDeque<>();',
      '        queue.add(root);',
      '        int i = 1;',
      '        while (!queue.isEmpty() && i < a.length) {',
      '            TreeNode node = queue.poll();',
      '            if (i < a.length && a[i] != null) { node.left = new TreeNode(a[i]); queue.add(node.left); }',
      '            i++;',
      '            if (i < a.length && a[i] != null) { node.right = new TreeNode(a[i]); queue.add(node.right); }',
      '            i++;',
      '        }',
      '        return root;',
      '    }'
    );
    branches.push(
      '        if (o instanceof TreeNode) {',
      '            List<Object> v = new ArrayList<>();',
      '            java.util.LinkedList<TreeNode> queue = new java.util.LinkedList<>();',
      '            queue.add((TreeNode) o);',
      '            while (!queue.isEmpty()) {',
      '                TreeNode node = queue.poll();',
      '                v.add(node == null ? null : node.val);',
      '                if (node != null) { queue.add(node.left); queue.add(node.right); }',
      '            }',
      '            while (!v.isEmpty() && v.get(v.size() - 1) == null) v.remove(v.size() - 1);',
      '            return toJson(v);',
      '        }'
    );
  }
  return { helpers, branches };
}

function javaJsonExpr(expr, t) {
  return t && t.kind === 'node' ? `nodeJson(${expr})` : `toJson(${expr})`;
}

const JAVA_LIST = `class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}
`;

const JAVA_TREE = `class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }
}
`;

function buildJava(snippet, ex, L, nodes) {
  const solution = snippet || 'class Solution {\n}';
  const lines = ['import java.util.*;', '', 'public class Main {', '    public static void main(String[] args) {'];
  const supported = ex.kind !== 'none' && allTypes(ex).every(t => parseType(t));
  if (supported && ex.kind === 'function') {
    lines.splice(0, 0, `// ---- ${L.tests} ----`);
    const types = ex.params.map(p => parseType(p.type));
    const retType = ex.ret === 'void' ? null : parseType(ex.ret);
    ex.cases.forEach((c, i) => {
      lines.push('        {');
      ex.params.forEach((p, j) => lines.push(`            ${javaType(types[j])} a${j} = ${javaLiteral(types[j], c.args[j])};`));
      const call = `new Solution().${ex.name}(${ex.params.map((_, j) => `a${j}`).join(', ')})`;
      if (ex.ret === 'void') lines.push(`            ${call};`, `            check(${i + 1}, ${javaJsonExpr(`a${ex.outIndex}`, types[ex.outIndex])}, ${JSON.stringify(c.expected)});`);
      else lines.push(`            check(${i + 1}, ${javaJsonExpr(call, retType)}, ${JSON.stringify(c.expected)});`);
      lines.push('        }');
    });
  } else if (supported && ex.kind === 'design') {
    lines.splice(0, 0, `// ---- ${L.tests} ----`);
    ex.cases.forEach((c, i) => {
      lines.push('        {', '            List<String> out = new ArrayList<>();');
      c.calls.forEach((name, k) => {
        if (k === 0) {
          const args = ex.ctor.map((t, j) => javaLiteral(parseType(t), c.args[k][j])).join(', ');
          lines.push(`            ${ex.className} obj = new ${ex.className}(${args});`, '            out.add("null");');
          return;
        }
        const m = ex.methods[name];
        const args = m.params.map((t, j) => javaLiteral(parseType(t), c.args[k][j])).join(', ');
        if (m.ret === 'void') lines.push(`            obj.${name}(${args});`, '            out.add("null");');
        else lines.push(`            out.add(${javaJsonExpr(`obj.${name}(${args})`, parseType(m.ret))});`);
      });
      lines.push(`            check(${i + 1}, "[" + String.join(",", out) + "]", ${JSON.stringify(c.expected)});`, '        }');
    });
  } else {
    lines.push(commentBlock(ex, '//', L, '        '), `        System.out.println(${JSON.stringify(`${L.noTest}: ${L.seeDoc}`)});`);
  }
  const nodeParts = javaNodeParts(nodes);
  lines.push(
    '    }',
    '',
    '    static void check(int i, String result, String expected) {',
    `        if (expected == null) System.out.println("Test " + i + ": ${L.unknown} ${L.output}=" + result);`,
    `        else System.out.println("Test " + i + ": " + (result.equals(expected) ? "${L.ok}" : "${L.diff}") + " ${L.output}=" + result + "  ${L.expected}=" + expected);`,
    '    }',
    '',
    '    static String nodeJson(Object o) {',
    '        return o == null ? "[]" : toJson(o);',
    '    }',
    ...nodeParts.helpers,
    '',
    '    static String toJson(Object o) {',
    '        if (o == null) return "null";',
    ...nodeParts.branches,
    '        if (o instanceof String || o instanceof Character) return "\\"" + String.valueOf(o).replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"") + "\\"";',
    '        if (o instanceof Double || o instanceof Float) {',
    '            double d = ((Number) o).doubleValue();',
    '            return d == Math.rint(d) && !Double.isInfinite(d) ? String.valueOf((long) d) : String.valueOf(d);',
    '        }',
    '        if (o instanceof Number || o instanceof Boolean) return String.valueOf(o);',
    '        StringBuilder sb = new StringBuilder("[");',
    '        if (o.getClass().isArray()) {',
    '            for (int i = 0; i < java.lang.reflect.Array.getLength(o); i++) {',
    "                if (i > 0) sb.append(',');",
    '                sb.append(toJson(java.lang.reflect.Array.get(o, i)));',
    '            }',
    '        } else if (o instanceof Iterable) {',
    '            boolean first = true;',
    '            for (Object x : (Iterable<?>) o) {',
    "                if (!first) sb.append(',');",
    '                first = false;',
    '                sb.append(toJson(x));',
    '            }',
    '        } else {',
    '            return "\\"" + o + "\\"";',
    '        }',
    "        return sb.append(']').toString();",
    '    }',
    '}',
    ''
  );
  const files = { 'Main.java': lines.join('\n') };
  if (nodes.list) files['ListNode.java'] = JAVA_LIST;
  if (nodes.tree) files['TreeNode.java'] = JAVA_TREE;
  return { solution, files };
}

function csJsonExpr(expr, t) {
  return t && t.kind === 'node' ? `NodeJson(${expr})` : `Json(${expr})`;
}

function pascal(name) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function csNodesFile(nodes) {
  const parts = [];
  if (nodes.list)
    parts.push(`public class ListNode
{
    public int val;
    public ListNode next;
    public ListNode(int val = 0, ListNode next = null) { this.val = val; this.next = next; }
}
`);
  if (nodes.tree)
    parts.push(`public class TreeNode
{
    public int val;
    public TreeNode left;
    public TreeNode right;
    public TreeNode(int val = 0, TreeNode left = null, TreeNode right = null) { this.val = val; this.left = left; this.right = right; }
}
`);
  return parts.join('\n');
}

function buildCsharp(snippet, ex, L, nodes) {
  const solution = snippet || 'public class Solution\n{\n}';
  const lines = [
    `// ---- ${L.tests} ----`,
    'using System.Text.Json;',
    'using System.Text.Encodings.Web;',
    '',
    'public static class Program',
    '{',
    '    static readonly JsonSerializerOptions JsonOptions = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };',
    '',
    '    public static void Main()',
    '    {',
  ];
  const supported = ex.kind !== 'none' && allTypes(ex).every(t => parseType(t));
  if (supported && ex.kind === 'function') {
    const types = ex.params.map(p => parseType(p.type));
    const retType = ex.ret === 'void' ? null : parseType(ex.ret);
    ex.cases.forEach((c, i) => {
      lines.push('        {');
      ex.params.forEach((p, j) => lines.push(`            ${csType(types[j])} a${j} = ${csLiteral(types[j], c.args[j])};`));
      const call = `new Solution().${pascal(ex.name)}(${ex.params.map((_, j) => `a${j}`).join(', ')})`;
      const exp = c.expected === null ? 'null' : JSON.stringify(c.expected);
      if (ex.ret === 'void') lines.push(`            ${call};`, `            Check(${i + 1}, ${csJsonExpr(`a${ex.outIndex}`, types[ex.outIndex])}, ${exp});`);
      else lines.push(`            Check(${i + 1}, ${csJsonExpr(call, retType)}, ${exp});`);
      lines.push('        }');
    });
  } else if (supported && ex.kind === 'design') {
    ex.cases.forEach((c, i) => {
      lines.push('        {', '            var output = new List<string>();');
      c.calls.forEach((name, k) => {
        if (k === 0) {
          const args = ex.ctor.map((t, j) => csLiteral(parseType(t), c.args[k][j])).join(', ');
          lines.push(`            var obj = new ${ex.className}(${args});`, '            output.Add("null");');
          return;
        }
        const m = ex.methods[name];
        const args = m.params.map((t, j) => csLiteral(parseType(t), c.args[k][j])).join(', ');
        if (m.ret === 'void') lines.push(`            obj.${pascal(name)}(${args});`, '            output.Add("null");');
        else lines.push(`            output.Add(${csJsonExpr(`obj.${pascal(name)}(${args})`, parseType(m.ret))});`);
      });
      const exp = c.expected === null ? 'null' : JSON.stringify(c.expected);
      lines.push(`            Check(${i + 1}, "[" + string.Join(",", output) + "]", ${exp});`, '        }');
    });
  } else {
    lines[0] = `// ---- ${L.noTest} ----`;
    lines.push(commentBlock(ex, '//', L, '        '), `        Console.WriteLine(${JSON.stringify(`${L.noTest}: ${L.seeDoc}`)});`);
  }
  lines.push(
    '    }',
    '',
    '    static string Json(object o) => JsonSerializer.Serialize(Flatten(o), JsonOptions);',
    '',
    '    static string NodeJson(object o) => o == null ? "[]" : Json(o);',
    '',
    '    static object Flatten(object o)',
    '    {',
    '        if (o == null || o is string) return o;'
  );
  if (nodes.list)
    lines.push(
      '        if (o is ListNode l)',
      '        {',
      '            var v = new List<object>();',
      '            for (var n = l; n != null; n = n.next) v.Add(n.val);',
      '            return v;',
      '        }'
    );
  if (nodes.tree)
    lines.push(
      '        if (o is TreeNode t)',
      '        {',
      '            var v = new List<object>();',
      '            var queue = new Queue<TreeNode>();',
      '            queue.Enqueue(t);',
      '            while (queue.Count > 0)',
      '            {',
      '                var node = queue.Dequeue();',
      '                v.Add(node == null ? null : node.val);',
      '                if (node != null) { queue.Enqueue(node.left); queue.Enqueue(node.right); }',
      '            }',
      '            while (v.Count > 0 && v[v.Count - 1] == null) v.RemoveAt(v.Count - 1);',
      '            return v;',
      '        }'
    );
  lines.push(
    '        if (o is System.Collections.IEnumerable e)',
    '        {',
    '            var v = new List<object>();',
    '            foreach (var x in e) v.Add(Flatten(x));',
    '            return v;',
    '        }',
    '        return o;',
    '    }'
  );
  if (nodes.list)
    lines.push(
      '',
      '    static ListNode BuildList(int[] a)',
      '    {',
      '        ListNode head = null;',
      '        for (int i = a.Length - 1; i >= 0; i--) head = new ListNode(a[i], head);',
      '        return head;',
      '    }'
    );
  if (nodes.tree)
    lines.push(
      '',
      '    static TreeNode BuildTree(int?[] a)',
      '    {',
      '        if (a.Length == 0 || a[0] == null) return null;',
      '        var root = new TreeNode(a[0].Value);',
      '        var queue = new Queue<TreeNode>();',
      '        queue.Enqueue(root);',
      '        int i = 1;',
      '        while (queue.Count > 0 && i < a.Length)',
      '        {',
      '            var node = queue.Dequeue();',
      '            if (i < a.Length && a[i] != null) { node.left = new TreeNode(a[i].Value); queue.Enqueue(node.left); }',
      '            i++;',
      '            if (i < a.Length && a[i] != null) { node.right = new TreeNode(a[i].Value); queue.Enqueue(node.right); }',
      '            i++;',
      '        }',
      '        return root;',
      '    }'
    );
  lines.push(
    '',
    '    static void Check(int i, string result, string expected)',
    '    {',
    `        if (expected == null) Console.WriteLine($"Test {i}: ${L.unknown} ${L.output}={result}");`,
    `        else Console.WriteLine($"Test {i}: {(result == expected ? "${L.ok}" : "${L.diff}")} ${L.output}={result}  ${L.expected}={expected}");`,
    '    }',
    '}',
    ''
  );
  const files = { 'Program.cs': lines.join('\n') };
  if (nodes.list || nodes.tree) files['Nodes.cs'] = csNodesFile(nodes);
  return { solution, files };
}

const CPP_INCLUDES = ['iostream', 'vector', 'string', 'unordered_map', 'unordered_set', 'map', 'set', 'queue', 'stack', 'deque', 'algorithm', 'numeric', 'climits', 'cmath', 'functional'];

function cppTypesFile(nodes) {
  const parts = ['#pragma once', ...CPP_INCLUDES.map(h => `#include <${h}>`), 'using namespace std;', ''];
  if (nodes.list)
    parts.push('struct ListNode {', '    int val;', '    ListNode *next;', '    ListNode() : val(0), next(nullptr) {}', '    ListNode(int x) : val(x), next(nullptr) {}', '    ListNode(int x, ListNode *next) : val(x), next(next) {}', '};', '');
  if (nodes.tree)
    parts.push(
      'struct TreeNode {',
      '    int val;',
      '    TreeNode *left;',
      '    TreeNode *right;',
      '    TreeNode() : val(0), left(nullptr), right(nullptr) {}',
      '    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}',
      '    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}',
      '};',
      ''
    );
  return parts.join('\n');
}

function buildCpp(snippet, ex, L, nodes) {
  const solution = snippet || 'class Solution {\npublic:\n};';
  const main = `#include "solution.cpp"\n\nint main() {\n${commentBlock(ex, '//', L, '    ')}\n    return 0;\n}\n`;
  return { solution, files: { 'lc_types.h': cppTypesFile(nodes), 'main.cpp': main } };
}

function goTypesFile(nodes) {
  const parts = ['package main', ''];
  if (nodes.list) parts.push('type ListNode struct {', '\tVal  int', '\tNext *ListNode', '}', '');
  if (nodes.tree) parts.push('type TreeNode struct {', '\tVal   int', '\tLeft  *TreeNode', '\tRight *TreeNode', '}', '');
  return parts.join('\n');
}

function buildGo(snippet, ex, L, nodes) {
  const solution = snippet || '';
  const files = { 'main.go': `package main\n\nfunc main() {\n${commentBlock(ex, '//', L, '\t')}\n}\n` };
  if (nodes.list || nodes.tree) files['lc_types.go'] = goTypesFile(nodes);
  return { solution, files };
}

function rustTypesFile(nodes) {
  const parts = [];
  if (nodes.list)
    parts.push(`#[derive(PartialEq, Eq, Clone, Debug)]
pub struct ListNode {
    pub val: i32,
    pub next: Option<Box<ListNode>>,
}

impl ListNode {
    #[inline]
    pub fn new(val: i32) -> Self {
        ListNode { next: None, val }
    }
}
`);
  if (nodes.tree)
    parts.push(`#[derive(Debug, PartialEq, Eq)]
pub struct TreeNode {
    pub val: i32,
    pub left: Option<std::rc::Rc<std::cell::RefCell<TreeNode>>>,
    pub right: Option<std::rc::Rc<std::cell::RefCell<TreeNode>>>,
}

impl TreeNode {
    #[inline]
    pub fn new(val: i32) -> Self {
        TreeNode { val, left: None, right: None }
    }
}
`);
  return parts.join('\n');
}

function buildRust(snippet, ex, L, nodes) {
  const solution = snippet || 'impl Solution {\n}';
  const any = nodes.list || nodes.tree;
  const main = `#![allow(dead_code, unused_imports)]
${any ? 'mod lc_types;\nuse lc_types::*;\n' : ''}
struct Solution;

include!("solution.rs");

fn main() {
${commentBlock(ex, '//', L, '    ')}
}
`;
  const files = { 'main.rs': main };
  if (any) files['lc_types.rs'] = rustTypesFile(nodes);
  return { solution, files };
}

const BUILDERS = {
  python: buildPython,
  javascript: (s, ex, L, n) => buildJs(s, ex, false, L, n),
  typescript: (s, ex, L, n) => buildJs(s, ex, true, L, n),
  java: buildJava,
  csharp: buildCsharp,
  cpp: buildCpp,
  go: buildGo,
  rust: buildRust,
};

const TEST_FILES = {
  python: 'tests.py',
  javascript: 'tests.js',
  typescript: 'tests.ts',
  java: 'Main.java',
  csharp: 'Program.cs',
  cpp: 'main.cpp',
  go: 'main.go',
  rust: 'main.rs',
};

const HEADERS = {
  python: nodes => (nodes.list || nodes.tree ? 'from lc_types import *\n\n\n' : `${PY_TYPING}\n\n\n`),
  java: () => 'import java.util.*;\n\n',
  cpp: () => '#include "lc_types.h"\n\n',
  go: () => 'package main\n\n',
};

const HEADER_CANDIDATES = {
  python: ['from lc_types import *', PY_TYPING],
  java: ['import java.util.*;'],
  cpp: ['#include "lc_types.h"'],
  go: ['package main'],
};

const TESTED_LANGS = ['python', 'javascript', 'typescript', 'java', 'csharp'];

function buildWorkspace(langDef, question, lang = 'tr') {
  const L = labels(lang);
  const snippet = question?.codeSnippets?.find(s => s.langSlug === langDef.slug)?.code || '';
  const ex = question ? parseQuestion(question, lang) : none(L.reasons.noData, null);
  const nodes = usesNodes(snippet, ex);
  let hasTests = ex.kind !== 'none' && TESTED_LANGS.includes(langDef.id);
  if (hasTests && ['java', 'csharp'].includes(langDef.id) && !allTypes(ex).every(t => parseType(t))) hasTests = false;
  let testNote = null;
  if (ex.kind === 'none') testNote = ex.reason;
  else if (!TESTED_LANGS.includes(langDef.id)) testNote = L.reasons.lang;
  else if (!hasTests) testNote = L.reasons.types;
  const built = BUILDERS[langDef.id](snippet, ex, L, nodes);
  const header = HEADERS[langDef.id] ? HEADERS[langDef.id](nodes) : '';
  return { ...built, header, nodes, testFile: TEST_FILES[langDef.id], hasTests, testNote, kind: ex.kind, exampleCount: ex.cases ? ex.cases.length : 0 };
}

const LEGACY_MARKER = /^[ \t]*(#|\/\/) ---- (Ornek testler|Example tests|Otomatik test yok|No automatic tests)\b.*$/m;

function stripSolution(langDef, code) {
  let text = String(code || '');
  const marker = LEGACY_MARKER.exec(text);
  if (marker) text = text.slice(0, marker.index);
  const candidates = HEADER_CANDIDATES[langDef.id] || [];
  if (candidates.length) {
    const lines = text.split('\n');
    const first = lines.findIndex(l => l.trim() !== '');
    if (first >= 0 && candidates.includes(lines[first].trim())) {
      lines.splice(0, first + 1);
      while (lines.length && lines[0].trim() === '') lines.shift();
      text = lines.join('\n');
    }
  }
  return text.replace(/\s+$/, '') + '\n';
}

function withHeader(header, solution) {
  return `${header || ''}${solution}`;
}

module.exports = { buildWorkspace, stripSolution, withHeader, parseQuestion, parseType, htmlToText, parseOutputs };
