import fs from 'fs';
import path from 'path';

function getPaths() {
  const dataDir = path.join(process.cwd(), 'data');
  const dataFile = path.join(dataDir, 'feedback.json');
  const seedFile = path.join(dataDir, 'feedback.example.json');
  return { dataDir, dataFile, seedFile };
}

function ensureFile() {
  const { dataDir, dataFile, seedFile } = getPaths();

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataFile)) {
    const seed = fs.existsSync(seedFile) ? fs.readFileSync(seedFile, 'utf-8') : '[]';
    fs.writeFileSync(dataFile, seed, 'utf-8');
  }
}

export function readAll() {
  ensureFile();
  const { dataFile } = getPaths();
  const raw = fs.readFileSync(dataFile, 'utf-8');
  return JSON.parse(raw);
}

export function writeAll(items) {
  ensureFile();
  const { dataFile } = getPaths();
  fs.writeFileSync(dataFile, JSON.stringify(items, null, 2), 'utf-8');
}
