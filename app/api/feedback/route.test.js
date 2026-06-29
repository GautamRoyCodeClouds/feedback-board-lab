import fs from 'fs';
import path from 'path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/server', () => ({
  NextResponse: {
    json: (body, init = {}) => Response.json(body, init),
  },
}));

const dataFile = path.join(process.cwd(), 'data', 'feedback.json');
let DELETE;
let POST;

function resetFeedback(items = []) {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(items, null, 2), 'utf-8');
}

function jsonRequest(url, body, headers = {}) {
  return new Request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe('/api/feedback', () => {
  beforeAll(async () => {
    ({ DELETE, POST } = await import('./route'));
  });

  beforeEach(() => {
    process.env.ADMIN_KEY = 'test-admin-key';
    resetFeedback();
  });

  it('returns 400 for invalid POST input', async () => {
    const response = await POST(jsonRequest('http://localhost/api/feedback', {
      name: 'A'.repeat(101),
      text: 'Valid feedback',
    }));

    expect(response.status).toBe(400);
  });

  it('returns 403 for DELETE without authorization', async () => {
    resetFeedback([{ id: '1', name: 'Test', text: 'Delete me', createdAt: new Date().toISOString() }]);

    const response = await DELETE(jsonRequest('http://localhost/api/feedback', { id: '1' }));

    expect(response.status).toBe(403);
  });

  it('returns 201 and stores valid feedback', async () => {
    const response = await POST(jsonRequest('http://localhost/api/feedback', {
      name: 'Ada',
      text: 'This is ready for review.',
    }));
    const body = await response.json();
    const stored = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      name: 'Ada',
      text: 'This is ready for review.',
    });
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      name: 'Ada',
      text: 'This is ready for review.',
    });
  });
});
