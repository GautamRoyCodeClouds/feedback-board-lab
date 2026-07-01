import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/store', () => ({
  readAll: vi.fn(),
  writeAll: vi.fn(),
}));

import { readAll, writeAll } from '../lib/store';
import { GET, POST, DELETE } from '../app/api/feedback/route';

const ADMIN_KEY = process.env.ADMIN_KEY;

function makeRequest(method, { body, headers } = {}) {
  return new Request('http://localhost/api/feedback', {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  readAll.mockReturnValue([
    { id: '1', name: 'Alice', text: 'Hi there', createdAt: new Date().toISOString() },
  ]);
});

describe('GET /api/feedback', () => {
  it('returns items with a displayTime field', async () => {
    const res = await GET();
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data[0]).toHaveProperty('displayTime');
    expect(typeof data[0].displayTime).toBe('string');
  });
});

describe('POST /api/feedback', () => {
  it('rejects an empty payload with 400 and does not write', async () => {
    const res = await POST(makeRequest('POST', { body: { name: '', text: '' } }));
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBeDefined();
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('rejects text longer than 2000 characters with 400', async () => {
    const res = await POST(
      makeRequest('POST', { body: { name: 'Dave', text: 'x'.repeat(2001) } })
    );
    expect(res.status).toBe(400);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('accepts a valid submission and returns 201', async () => {
    const res = await POST(
      makeRequest('POST', { body: { name: 'Dave', text: 'Nice work!' } })
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe('Dave');
    expect(data.text).toBe('Nice work!');
    expect(data.id).toBeDefined();
    expect(data.createdAt).toBeDefined();
    expect(writeAll).toHaveBeenCalledTimes(1);
  });

  it('returns 500 (not a silent failure) when storage write throws', async () => {
    writeAll.mockImplementation(() => {
      throw new Error('disk full');
    });
    const res = await POST(
      makeRequest('POST', { body: { name: 'Dave', text: 'Nice work!' } })
    );
    expect(res.status).toBe(500);
    const data = await res.json();
    expect(data.error).toBeDefined();
  });
});

describe('DELETE /api/feedback', () => {
  it('rejects a request with no Authorization header — 403', async () => {
    const res = await DELETE(makeRequest('DELETE', { body: { id: '1' } }));
    expect(res.status).toBe(403);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('rejects a request with the wrong admin key — 403', async () => {
    const res = await DELETE(
      makeRequest('DELETE', {
        body: { id: '1' },
        headers: { Authorization: 'Bearer wrong-key' },
      })
    );
    expect(res.status).toBe(403);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('rejects a request that still tries the old client-trusted isAdmin flag — 403', async () => {
    const res = await DELETE(
      makeRequest('DELETE', { body: { id: '1', isAdmin: true } })
    );
    expect(res.status).toBe(403);
  });

  it('deletes when the correct admin key is supplied', async () => {
    const res = await DELETE(
      makeRequest('DELETE', {
        body: { id: '1' },
        headers: { Authorization: `Bearer ${ADMIN_KEY}` },
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(writeAll).toHaveBeenCalledTimes(1);
    expect(writeAll).toHaveBeenCalledWith([]);
  });
});
