import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next/server', () => ({
  NextResponse: {
    json: (data, init = {}) =>
      new Response(JSON.stringify(data), {
        status: init?.status ?? 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  },
}));

vi.mock('../lib/store.js', () => ({
  readAll: vi.fn(() => []),
  writeAll: vi.fn(),
}));

vi.mock('../lib/dateUtils.js', () => ({
  formatRelativeTime: vi.fn((s) => s),
}));

import { POST, DELETE } from '../app/api/feedback/route.js';
import { readAll, writeAll } from '../lib/store.js';

const ADMIN_KEY = 'test-admin-key';

beforeEach(() => {
  process.env.ADMIN_KEY = ADMIN_KEY;
  vi.clearAllMocks();
  readAll.mockReturnValue([]);
});

function postRequest(body) {
  return new Request('http://localhost/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function deleteRequest(body, authKey) {
  return new Request('http://localhost/api/feedback', {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(authKey !== undefined && { Authorization: `Bearer ${authKey}` }),
    },
    body: JSON.stringify(body),
  });
}

describe('POST /api/feedback', () => {
  it('returns 201 and saves for valid input', async () => {
    const res = await POST(postRequest({ name: 'Alice', text: 'Great!' }));
    expect(res.status).toBe(201);
    expect(writeAll).toHaveBeenCalledOnce();
  });

  it('returns 400 when name is missing', async () => {
    const res = await POST(postRequest({ text: 'No name here' }));
    expect(res.status).toBe(400);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('returns 400 when name exceeds 100 chars', async () => {
    const res = await POST(postRequest({ name: 'a'.repeat(101), text: 'Hi' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when text is missing', async () => {
    const res = await POST(postRequest({ name: 'Alice' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when text exceeds 2000 chars', async () => {
    const res = await POST(postRequest({ name: 'Alice', text: 'x'.repeat(2001) }));
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/feedback', () => {
  it('returns 403 when Authorization header is absent', async () => {
    const res = await DELETE(deleteRequest({ id: '1' }));
    expect(res.status).toBe(403);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('returns 403 when Authorization header is wrong', async () => {
    const res = await DELETE(deleteRequest({ id: '1' }, 'wrong-key'));
    expect(res.status).toBe(403);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('returns 200 and removes entry when Authorization is correct', async () => {
    const seed = [{ id: '1', name: 'Alice', text: 'Hi', createdAt: '2024-01-01T00:00:00Z' }];
    readAll.mockReturnValue(seed);

    const res = await DELETE(deleteRequest({ id: '1' }, ADMIN_KEY));
    expect(res.status).toBe(200);
    expect(writeAll).toHaveBeenCalledWith([]);
  });
});
