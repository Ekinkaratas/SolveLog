const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const target = path.join(root, '.env');
const example = path.join(root, '.env.example');

if (fs.existsSync(target)) {
  console.log('.env already exists, left unchanged.');
} else if (fs.existsSync(example)) {
  fs.copyFileSync(example, target);
  console.log('.env created from .env.example.');
} else {
  console.log('.env.example not found, skipped.');
}
