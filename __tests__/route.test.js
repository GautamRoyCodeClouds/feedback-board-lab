import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the JSON-file store so tests never touch the filesystem.
vi.mock('../lib/store', () => {
  let items = [];
  return {
    readAll: vi.fn(() => items),
    writeAll: vi.fn((next) => {
      items = next;
    }),
    __reset: (seed) => {
      items = seed;
    },
  };
});

import { GET, POST, DELETE } from '../app/api/feedback/route';
import * as store from '../lib/store';

const ADMIN_KEY = 'test-admin-key';

function mockRequest({ body, headers = {} } = {}) {
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
  );
  return {
    json: async () => {
      if (body === undefined) throw new Error('no body');
      return body;
    },
    headers: { get: (k) => lower[k.toLowerCase()] ?? null },
  };
}

beforeEach(() => {
  process.env.ADMIN_KEY = ADMIN_KEY;
  store.__reset([
    { id: '1', name: 'Alice', text: 'Hello', createdAt: '2024-11-14T12:00:00.000Z' },
  ]);
  vi.clearAllMocks();
});

describe('POST /api/feedback', () => {
  it('creates feedback with 201 for valid input', async () => {
    const res = await POST(mockRequest({ body: { name: 'Bob', text: 'Nice app' } }));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.name).toBe('Bob');
    expect(json.text).toBe('Nice app');
    expect(store.writeAll).toHaveBeenCalledOnce();
  });

  it('rejects missing name with 400', async () => {
    const res = await POST(mockRequest({ body: { text: 'No name here' } }));
    expect(res.status).toBe(400);
    expect(store.writeAll).not.toHaveBeenCalled();
  });

  it('rejects missing text with 400', async () => {
    const res = await POST(mockRequest({ body: { name: 'Bob' } }));
    expect(res.status).toBe(400);
  });

  it('rejects an over-long name (>100) with 400', async () => {
    const res = await POST(mockRequest({ body: { name: 'x'.repeat(101), text: 'ok' } }));
    expect(res.status).toBe(400);
  });

  it('rejects an over-long text (>2000) with 400', async () => {
    const res = await POST(mockRequest({ body: { name: 'Bob', text: 'x'.repeat(2001) } }));
    expect(res.status).toBe(400);
  });

  it('does NOT interpret text as HTML — it is stored verbatim', async () => {
    const payload = '<b>bold</b>';
    const res = await POST(mockRequest({ body: { name: 'Bob', text: payload } }));
    const json = await res.json();
    // Stored as-is; the front-end renders it as plain text (no XSS).
    expect(json.text).toBe(payload);
  });
});

describe('DELETE /api/feedback', () => {
  it('returns 403 when the Authorization header is missing', async () => {
    const res = await DELETE(mockRequest({ body: { id: '1' } }));
    expect(res.status).toBe(403);
    expect(store.writeAll).not.toHaveBeenCalled();
  });

  it('returns 403 for a wrong admin key', async () => {
    const res = await DELETE(
      mockRequest({ body: { id: '1' }, headers: { Authorization: 'Bearer wrong' } })
    );
    expect(res.status).toBe(403);
  });

  it('deletes with a valid admin key', async () => {
    const res = await DELETE(
      mockRequest({ body: { id: '1' }, headers: { Authorization: `Bearer ${ADMIN_KEY}` } })
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(store.readAll()).toHaveLength(0);
  });

  it('returns 400 when id is missing but auth is valid', async () => {
    const res = await DELETE(
      mockRequest({ body: {}, headers: { Authorization: `Bearer ${ADMIN_KEY}` } })
    );
    expect(res.status).toBe(400);
  });

  it('returns 500 when ADMIN_KEY is not configured', async () => {
    delete process.env.ADMIN_KEY;
    const res = await DELETE(
      mockRequest({ body: { id: '1' }, headers: { Authorization: 'Bearer anything' } })
    );
    expect(res.status).toBe(500);
  });
});

describe('GET /api/feedback', () => {
  it('returns all items with a displayTime field', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json)).toBe(true);
    expect(json[0]).toHaveProperty('displayTime');
  });
});
