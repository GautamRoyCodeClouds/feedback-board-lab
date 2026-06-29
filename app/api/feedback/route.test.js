import { describe, it, expect, vi, beforeAll } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('../../../lib/store.js', () => ({
  readAll: vi.fn(() => []),
  writeAll: vi.fn(),
}));

import { POST, DELETE } from './route.js';

beforeAll(() => {
  process.env.ADMIN_KEY = 'test-admin-key';
});

function makeRequest(method, body, extraHeaders = {}) {
  return new NextRequest('http://localhost/api/feedback', {
    method,
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
  });
}

describe('POST /api/feedback', () => {
  it('returns 400 when name is missing', async () => {
    const res = await POST(makeRequest('POST', { text: 'Some feedback' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when text is missing', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when name exceeds 100 chars', async () => {
    const res = await POST(makeRequest('POST', { name: 'x'.repeat(101), text: 'Some feedback' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when text exceeds 2000 chars', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice', text: 'x'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('returns 201 for valid input', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice', text: 'Great app!' }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.name).toBe('Alice');
    expect(body.text).toBe('Great app!');
  });
});

describe('DELETE /api/feedback', () => {
  it('returns 403 when Authorization header is absent', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '123' }));
    expect(res.status).toBe(403);
  });

  it('returns 403 when Authorization header has the wrong key', async () => {
    const res = await DELETE(
      makeRequest('DELETE', { id: '123' }, { Authorization: 'Bearer wrong-key' }),
    );
    expect(res.status).toBe(403);
  });

  it('returns 200 for a valid admin key', async () => {
    const res = await DELETE(
      makeRequest('DELETE', { id: '123' }, { Authorization: 'Bearer test-admin-key' }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });
});
