import fs from 'fs';
import os from 'os';
import path from 'path';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { GET, POST, DELETE } from '../app/api/feedback/route.js';

const originalCwd = process.cwd();
let tempDir;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'feedback-board-'));
  process.chdir(tempDir);
  process.env.ADMIN_KEY = 'test-admin';
});

afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tempDir, { recursive: true, force: true });
  delete process.env.ADMIN_KEY;
});

describe('feedback API route', () => {
  it('returns 400 for invalid POST payload', async () => {
    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', text: '' }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBeDefined();
  });

  it('creates feedback with valid input', async () => {
    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alice', text: 'Great app!' }),
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.name).toBe('Alice');
    expect(body.text).toBe('Great app!');

    const saved = JSON.parse(fs.readFileSync(path.join('data', 'feedback.json'), 'utf-8'));
    expect(saved).toHaveLength(1);
    expect(saved[0].name).toBe('Alice');
  });

  it('returns 403 for DELETE without valid auth', async () => {
    const request = new Request('http://localhost/api/feedback', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: '1' }),
    });

    const response = await DELETE(request);
    expect(response.status).toBe(403);
    const body = await response.json();
    expect(body.error).toBe('Forbidden');
  });

  it('deletes feedback when valid auth is provided', async () => {
    const dataPath = path.join('data', 'feedback.json');
    fs.mkdirSync(path.dirname(dataPath), { recursive: true });
    fs.writeFileSync(dataPath, JSON.stringify([{ id: '1', name: 'Bob', text: 'Nice!', createdAt: new Date().toISOString() }]), 'utf-8');

    const request = new Request('http://localhost/api/feedback', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        authorization: 'Bearer test-admin',
      },
      body: JSON.stringify({ id: '1' }),
    });

    const response = await DELETE(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);

    const saved = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    expect(saved).toEqual([]);
  });
});
