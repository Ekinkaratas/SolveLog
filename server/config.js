const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const ENV_FILE = path.join(ROOT_DIR, '.env');

function loadEnv() {
  if (!fs.existsSync(ENV_FILE)) return false;
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(ENV_FILE);
    return true;
  }
  console.warn('.env could not be loaded: Node.js 20.12+ is required.');
  return false;
}

function value(name) {
  const v = process.env[name];
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
}

function dirValue(name, fallback) {
  const v = value(name);
  return v ? path.resolve(ROOT_DIR, v) : fallback;
}

const envLoaded = loadEnv();

const config = {
  envLoaded,
  port: Number(value('PORT')) || 3000,
  host: value('HOST') || '127.0.0.1',
  dataDir: dirValue('LT_DATA_DIR', path.join(ROOT_DIR, 'data')),
  backupDir: dirValue('LT_BACKUP_DIR', path.join(ROOT_DIR, 'backups')),
  workspaceDir: dirValue('LT_WORKSPACE_DIR', path.join(os.tmpdir(), 'leetcode-tracker')),
};

module.exports = config;
