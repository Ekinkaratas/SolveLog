const fs = require('fs');
const path = require('path');

const { backupDir: BACKUP_DIR } = require('./config');
const KEEP = 20;

function stamp(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function backupDb(db) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const base = `app-${stamp()}`;
  let file = path.join(BACKUP_DIR, `${base}.db`);
  for (let i = 1; fs.existsSync(file); i++) file = path.join(BACKUP_DIR, `${base}-${i}.db`);
  await db.backup(file);
  pruneBackups();
  return file;
}

function pruneBackups() {
  const files = fs
    .readdirSync(BACKUP_DIR)
    .filter(f => /^app-.*\.db$/.test(f))
    .map(f => ({ f, t: fs.statSync(path.join(BACKUP_DIR, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t || b.f.localeCompare(a.f));
  for (const { f } of files.slice(KEEP)) fs.unlinkSync(path.join(BACKUP_DIR, f));
}

module.exports = { backupDb, pruneBackups, BACKUP_DIR };
