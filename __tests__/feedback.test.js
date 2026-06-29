/**
 * Vitest tests for app/api/feedback/route.js
 *
 * Tests the GET, POST, and DELETE handlers directly by importing them.
 * lib/store is mocked so no filesystem access occurs during tests.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// ─── Mock lib/store so tests are fully in-memory ────────────────────────────
vi.mock('../lib/store', () => ({
  readAll: vi.fn(),
  writeAll: vi.fn(),
}));

import { readAll, writeAll } from '../lib/store';
import { GET, POST, DELETE } from '../app/api/feedback/route';

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Build a minimal NextRequest-compatible object for the handlers. */
function makeRequest({ method = 'GET', body = null, headers = {} } = {}) {
  return {
    json: async () => body,
    headers: {
      get: (key) => headers[key.toLowerCase()] ?? null,
    },
    method,
  };
}

const VALID_ADMIN_KEY = 'test-admin-secret';
const SEED_ITEMS = [
  { id: '1', name: 'Alice', text: 'Great!', createdAt: '2024-01-01T00:00:00.000Z' },
  { id: '2', name: 'Bob', text: 'Needs work.', createdAt: '2024-01-02T00:00:00.000Z' },
];

// ─── Test setup ─────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.clearAllMocks();
  // Provide ADMIN_KEY via process.env for every test
  process.env.ADMIN_KEY = VALID_ADMIN_KEY;
  // Default: store returns a fresh copy of seed items
  readAll.mockReturnValue(JSON.parse(JSON.stringify(SEED_ITEMS)));
  writeAll.mockImplementation(() => {});
});

// ─── GET ────────────────────────────────────────────────────────────────────

describe('GET /api/feedback', () => {
  it('returns 200 with the feedback list', async () => {
    const res = await GET(makeRequest());
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data).toHaveLength(SEED_ITEMS.length);
  });

  it('includes a displayTime field on each item', async () => {
    const res = await GET(makeRequest());
    const data = await res.json();
    for (const item of data) {
      expect(item).toHaveProperty('displayTime');
      expect(typeof item.displayTime).toBe('string');
    }
  });
});

// ─── POST ───────────────────────────────────────────────────────────────────

describe('POST /api/feedback', () => {
  it('returns 201 and the new item for valid input', async () => {
    const req = makeRequest({ body: { name: 'Carol', text: 'Love it!' } });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe('Carol');
    expect(data.text).toBe('Love it!');
    expect(data).toHaveProperty('id');
    expect(data).toHaveProperty('createdAt');
    expect(writeAll).toHaveBeenCalledOnce();
  });

  it('returns 400 when name is missing', async () => {
    const req = makeRequest({ body: { text: 'Hello' } });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data).toHaveProperty('error');
  });

  it('returns 400 when text is missing', async () => {
    const req = makeRequest({ body: { name: 'Dave' } });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 when name exceeds 100 characters', async () => {
    const req = makeRequest({ body: { name: 'A'.repeat(101), text: 'Hi' } });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 when text exceeds 2000 characters', async () => {
    const req = makeRequest({ body: { name: 'Eve', text: 'B'.repeat(2001) } });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 400 for an empty body object', async () => {
    const req = makeRequest({ body: {} });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('returns 500 and does NOT claim success if the write throws', async () => {
    writeAll.mockImplementation(() => { throw new Error('disk full'); });
    const req = makeRequest({ body: { name: 'Frank', text: 'Test' } });
    const res = await POST(req);
    expect(res.status).toBe(500);
  });
});

// ─── DELETE ─────────────────────────────────────────────────────────────────

describe('DELETE /api/feedback', () => {
  it('returns 403 when no Authorization header is provided', async () => {
    const req = makeRequest({ body: { id: '1' } });
    const res = await DELETE(req);
    expect(res.status).toBe(403);
  });

  it('returns 403 when the Authorization token is wrong', async () => {
    const req = makeRequest({
      body: { id: '1' },
      headers: { authorization: 'Bearer wrong-key' },
    });
    const res = await DELETE(req);
    expect(res.status).toBe(403);
  });

  it('returns 200 and removes the item with a valid token', async () => {
    const req = makeRequest({
      body: { id: '1' },
      headers: { authorization: `Bearer ${VALID_ADMIN_KEY}` },
    });
    const res = await DELETE(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    // Verify writeAll was called with Alice's entry removed
    expect(writeAll).toHaveBeenCalledOnce();
    const savedItems = writeAll.mock.calls[0][0];
    expect(savedItems.find((i) => i.id === '1')).toBeUndefined();
    expect(savedItems.find((i) => i.id === '2')).toBeDefined();
  });

  it('returns 403 even if client sends isAdmin:true in the body (old attack)', async () => {
    // Ensure the old client-supplied isAdmin trick no longer works
    const req = makeRequest({
      body: { id: '1', isAdmin: true },
      // No Authorization header
    });
    const res = await DELETE(req);
    expect(res.status).toBe(403);
  });

  it('returns 500 if the write throws after successful auth', async () => {
    writeAll.mockImplementation(() => { throw new Error('disk full'); });
    const req = makeRequest({
      body: { id: '1' },
      headers: { authorization: `Bearer ${VALID_ADMIN_KEY}` },
    });
    const res = await DELETE(req);
    expect(res.status).toBe(500);
  });
});
