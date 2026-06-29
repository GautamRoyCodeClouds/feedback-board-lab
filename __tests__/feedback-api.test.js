import { describe, it, expect, beforeEach } from 'vitest';
import * as api from '../app/api/feedback/route.js';
import { readAll, writeAll } from '../lib/store.js';

function makeReq(body = {}, headers = {}) {
  return {
    json: async () => body,
    headers: {
      get: (k) => headers[k.toLowerCase()] || null,
    },
  };
}

describe('feedback API', () => {
  beforeEach(() => {
    // start from a clean file
    writeAll([]);
    delete process.env.ADMIN_KEY;
  });

  it('POST - happy path creates item', async () => {
    const req = makeReq({ name: 'Alice', text: 'Hello world' });
    const res = await api.POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data).toHaveProperty('id');
    expect(data.name).toBe('Alice');
    const items = readAll();
    expect(items.length).toBe(1);
  });

  it('POST - validation error returns 400', async () => {
    const req = makeReq({ name: '', text: 'x' });
    const res = await api.POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toHaveProperty('error');
  });

  it('DELETE - missing/invalid auth returns 403', async () => {
    process.env.ADMIN_KEY = 'secret';
    // create an item
    writeAll([{ id: '1', name: 'A', text: 't', createdAt: new Date().toISOString() }]);
    const req = makeReq({ id: '1' }, { authorization: 'Bearer wrong' });
    const res = await api.DELETE(req);
    expect(res.status).toBe(403);
  });

  it('DELETE - success with valid auth', async () => {
    process.env.ADMIN_KEY = 'secret';
    writeAll([{ id: '2', name: 'B', text: 't', createdAt: new Date().toISOString() }]);
    const req = makeReq({ id: '2' }, { authorization: 'Bearer secret' });
    const res = await api.DELETE(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ success: true });
    const items = readAll();
    expect(items.find((i) => i.id === '2')).toBeUndefined();
  });
});
