import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the file store so tests never touch disk.
const store = { items: [] };
vi.mock('../lib/store', () => ({
  readAll: () => store.items,
  writeAll: (next) => { store.items = next; },
}));

const ADMIN_KEY = 'test-admin-key';

function jsonRequest(method, body, headers = {}) {
  return new Request('http://localhost/api/feedback', {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

let route;
beforeEach(async () => {
  store.items = [];
  process.env.ADMIN_KEY = ADMIN_KEY;
  vi.resetModules();
  route = await import('../app/api/feedback/route.js');
});

describe('POST /api/feedback', () => {
  it('rejects invalid input with 400', async () => {
    const res = await route.POST(jsonRequest('POST', { name: '', text: '' }));
    expect(res.status).toBe(400);
  });

  it('rejects over-long text with 400', async () => {
    const res = await route.POST(jsonRequest('POST', { name: 'A', text: 'x'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('accepts valid input with 201 and stores it', async () => {
    const res = await route.POST(jsonRequest('POST', { name: 'Dana', text: 'Nice!' }));
    expect(res.status).toBe(201);
    const created = await res.json();
    expect(created.name).toBe('Dana');
    expect(store.items).toHaveLength(1);
  });
});

describe('DELETE /api/feedback', () => {
  it('returns 403 without a valid admin key', async () => {
    store.items = [{ id: '1', name: 'A', text: 'b', createdAt: '2024-01-01T00:00:00Z' }];
    const res = await route.DELETE(jsonRequest('DELETE', { id: '1' }));
    expect(res.status).toBe(403);
    expect(store.items).toHaveLength(1);
  });

  it('deletes with a valid admin key', async () => {
    store.items = [{ id: '1', name: 'A', text: 'b', createdAt: '2024-01-01T00:00:00Z' }];
    const res = await route.DELETE(
      jsonRequest('DELETE', { id: '1' }, { Authorization: `Bearer ${ADMIN_KEY}` }),
    );
    expect(res.status).toBe(200);
    expect(store.items).toHaveLength(0);
  });
});
