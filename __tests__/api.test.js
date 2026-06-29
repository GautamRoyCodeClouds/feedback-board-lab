import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the store before importing route handlers so tests don't touch the filesystem
vi.mock('../lib/store', () => ({
  readAll: vi.fn(() => []),
  writeAll: vi.fn(() => Promise.resolve()),
}));

import { GET, POST, DELETE } from '../app/api/feedback/route';
import { readAll, writeAll } from '../lib/store';

function postRequest(body, headers = {}) {
  return new Request('http://localhost/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function deleteRequest(body, headers = {}) {
  return new Request('http://localhost/api/feedback', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks(); // resets implementations too, not just call history
  readAll.mockReturnValue([]);
  writeAll.mockResolvedValue(undefined);
  process.env.ADMIN_KEY = 'test-admin-key-abc123';
});

// ── GET ──────────────────────────────────────────────────────────────────────

describe('GET /api/feedback', () => {
  it('returns an array with displayTime for each item', async () => {
    readAll.mockReturnValue([
      { id: '1', name: 'Alice', text: 'Great!', createdAt: new Date().toISOString() },
    ]);
    const res = await GET(new Request('http://localhost/api/feedback'));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data[0].displayTime).toBeTruthy();
  });

  it('paginates — returns at most limit items', async () => {
    readAll.mockReturnValue(
      Array.from({ length: 30 }, (_, i) => ({
        id: String(i), name: 'X', text: 'Y', createdAt: new Date().toISOString(),
      }))
    );
    const res = await GET(new Request('http://localhost/api/feedback?limit=10'));
    const data = await res.json();
    expect(data.length).toBe(10);
    expect(res.headers.get('X-Total-Count')).toBe('30');
  });
});

// ── POST ─────────────────────────────────────────────────────────────────────

describe('POST /api/feedback', () => {
  it('returns 400 when name is missing', async () => {
    const res = await POST(postRequest({ text: 'hello' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when text is missing', async () => {
    const res = await POST(postRequest({ name: 'Alice' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when text exceeds 2000 characters', async () => {
    const res = await POST(postRequest({ name: 'Alice', text: 'x'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when name exceeds 100 characters', async () => {
    const res = await POST(postRequest({ name: 'A'.repeat(101), text: 'hello' }));
    expect(res.status).toBe(400);
  });

  it('returns 201 with valid payload and a UUID id', async () => {
    readAll.mockReturnValue([]);
    const res = await POST(postRequest({ name: 'Alice', text: 'Great app!' }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe('Alice');
    expect(data.text).toBe('Great app!');
    // UUID v4 pattern
    expect(data.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('returns 500 when writeAll rejects', async () => {
    readAll.mockReturnValue([]);
    writeAll.mockRejectedValue(new Error('disk full'));
    const res = await POST(postRequest({ name: 'Alice', text: 'hello' }));
    expect(res.status).toBe(500);
  });
});

// ── DELETE ───────────────────────────────────────────────────────────────────

describe('DELETE /api/feedback', () => {
  it('returns 403 without Authorization header', async () => {
    const res = await DELETE(deleteRequest({ id: '123' }));
    expect(res.status).toBe(403);
  });

  it('returns 403 with wrong token', async () => {
    const res = await DELETE(
      deleteRequest({ id: '123' }, { Authorization: 'Bearer wrong-token' })
    );
    expect(res.status).toBe(403);
  });

  it('returns 403 when isAdmin is sent in body instead of a real token (old exploit vector)', async () => {
    const res = await DELETE(deleteRequest({ id: '123', isAdmin: true }));
    expect(res.status).toBe(403);
  });

  it('returns 400 when id is missing', async () => {
    const res = await DELETE(
      deleteRequest({}, { Authorization: 'Bearer test-admin-key-abc123' })
    );
    expect(res.status).toBe(400);
  });

  it('returns 200 with correct token and valid id', async () => {
    readAll.mockReturnValue([{ id: '123', name: 'Alice', text: 'hi', createdAt: '' }]);
    const res = await DELETE(
      deleteRequest({ id: '123' }, { Authorization: 'Bearer test-admin-key-abc123' })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
  });

  it('returns 500 when writeAll rejects', async () => {
    readAll.mockReturnValue([{ id: '123', name: 'Alice', text: 'hi', createdAt: '' }]);
    writeAll.mockRejectedValue(new Error('disk full'));
    const res = await DELETE(
      deleteRequest({ id: '123' }, { Authorization: 'Bearer test-admin-key-abc123' })
    );
    expect(res.status).toBe(500);
  });
});
