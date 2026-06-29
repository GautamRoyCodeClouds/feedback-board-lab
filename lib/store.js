import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'feedback.json');
const SEED_FILE = path.join(DATA_DIR, 'feedback.example.json');

// F-08: Serialize all writes through a promise chain to prevent race conditions
// on concurrent requests overwriting each other's changes.
let writeQueue = Promise.resolve();

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const seed = fs.existsSync(SEED_FILE) ? fs.readFileSync(SEED_FILE, 'utf-8') : '[]';
    fs.writeFileSync(DATA_FILE, seed, 'utf-8');
  }
}

export function readAll() {
  ensureFile();
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw);
}

// F-08, F-09: Serialized writes + path containment assertion
export function writeAll(items) {
  writeQueue = writeQueue.then(() => {
    ensureFile();
    // Guard against any future path traversal if DATA_FILE ever derives from input
    const resolved = path.resolve(DATA_FILE);
    if (!resolved.startsWith(path.resolve(DATA_DIR) + path.sep)) {
      throw new Error('Path traversal detected');
    }
    fs.writeFileSync(resolved, JSON.stringify(items, null, 2), 'utf-8');
  });
  return writeQueue;
}
