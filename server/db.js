const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const { dataDir: DATA_DIR } = require('./config');
const DB_PATH = path.join(DATA_DIR, 'app.db');
const STATUSES = ['backlog', 'solved', 'hinted', 'failed'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS problems (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  lc_number INTEGER,
  difficulty TEXT,
  url TEXT,
  status TEXT NOT NULL DEFAULT 'backlog',
  minutes INTEGER,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
`);

const existingColumns = db.prepare('PRAGMA table_info(problems)').all().map(c => c.name);
for (const [name, type] of [['code', 'TEXT'], ['code_lang', 'TEXT'], ['started_at', 'TEXT']]) {
  if (!existingColumns.includes(name)) db.exec(`ALTER TABLE problems ADD COLUMN ${name} ${type}`);
}

function listProblems() {
  return db.prepare('SELECT * FROM problems ORDER BY status, position, id').all();
}

function getProblem(id) {
  return db.prepare('SELECT * FROM problems WHERE id = ?').get(id);
}

function findByNumber(lcNumber) {
  return db.prepare('SELECT * FROM problems WHERE lc_number = ?').get(lcNumber);
}

function createProblem({ title, lc_number = null, difficulty = null, url = null }) {
  const next = db.prepare("SELECT COALESCE(MAX(position), -1) + 1 AS p FROM problems WHERE status = 'backlog'").get().p;
  const info = db
    .prepare('INSERT INTO problems (title, lc_number, difficulty, url, status, position) VALUES (?, ?, ?, ?, ?, ?)')
    .run(title, lc_number, difficulty, url, 'backlog', next);
  return getProblem(info.lastInsertRowid);
}

const updateProblem = db.transaction((id, changes) => {
  const current = getProblem(id);
  if (!current) return null;
  const status = changes.status !== undefined ? changes.status : current.status;
  let minutes = changes.minutes !== undefined ? changes.minutes : current.minutes;
  if (status === 'backlog') minutes = null;
  db.prepare("UPDATE problems SET status = ?, minutes = ?, updated_at = datetime('now') WHERE id = ?").run(status, minutes, id);
  if (changes.minutes != null && status !== 'backlog') db.prepare('UPDATE problems SET started_at = NULL WHERE id = ?').run(id);

  if (changes.position !== undefined || status !== current.status) {
    const siblings = db
      .prepare('SELECT id FROM problems WHERE status = ? AND id != ? ORDER BY position, id')
      .all(status, id)
      .map(r => r.id);
    const target = changes.position !== undefined ? Math.max(0, Math.min(changes.position, siblings.length)) : siblings.length;
    siblings.splice(target, 0, id);
    const setPos = db.prepare('UPDATE problems SET position = ? WHERE id = ?');
    siblings.forEach((sid, i) => setPos.run(i, sid));
    if (status !== current.status) renumber(current.status);
  }
  return getProblem(id);
});

function renumber(status) {
  const ids = db.prepare('SELECT id FROM problems WHERE status = ? ORDER BY position, id').all(status).map(r => r.id);
  const setPos = db.prepare('UPDATE problems SET position = ? WHERE id = ?');
  ids.forEach((sid, i) => setPos.run(i, sid));
}

const deleteProblem = db.transaction(id => {
  const current = getProblem(id);
  if (!current) return false;
  db.prepare('DELETE FROM problems WHERE id = ?').run(id);
  renumber(current.status);
  return true;
});

const replaceAll = db.transaction(items => {
  db.prepare('DELETE FROM problems').run();
  const insert = db.prepare(`INSERT INTO problems
    (title, lc_number, difficulty, url, status, minutes, position, code, code_lang, created_at, updated_at)
    VALUES (@title, @lc_number, @difficulty, @url, @status, @minutes, @position, @code, @code_lang,
      COALESCE(@created_at, datetime('now')), COALESCE(@updated_at, datetime('now')))`);
  for (const p of items) insert.run(p);
  STATUSES.forEach(renumber);
  return items.length;
});

function getSetting(key, fallback) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  if (!row || row.value === null) return fallback;
  try {
    return JSON.parse(row.value);
  } catch {
    return fallback;
  }
}

function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value));
}

function saveCode(id, code, lang) {
  db.prepare("UPDATE problems SET code = ?, code_lang = ?, updated_at = datetime('now') WHERE id = ?").run(code, lang, id);
}

function startTimer(id) {
  db.prepare("UPDATE problems SET started_at = datetime('now') WHERE id = ?").run(id);
}

module.exports = {
  getSetting,
  setSetting,
  saveCode,
  startTimer,
  db,
  DB_PATH,
  STATUSES,
  DIFFICULTIES,
  listProblems,
  getProblem,
  findByNumber,
  createProblem,
  updateProblem,
  deleteProblem,
  replaceAll,
};
