import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/store', () => ({
  readAll: vi.fn(),
  writeAll: vi.fn(),
}));

import { GET, POST, DELETE } from '../app/api/feedback/route';
import { readAll, writeAll } from '../lib/store';

const VALID_KEY = 'test-secret';

function makeRequest(method, body, headers = {}) {
  return new Request('http://localhost/api/feedback', {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('GET /api/feedback', () => {
  it('returns all feedback with displayTime', async () => {
    readAll.mockReturnValue([
      { id: '1', name: 'Alice', text: 'Good', createdAt: new Date().toISOString() },
    ]);
    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(1);
    expect(data[0].name).toBe('Alice');
    expect(data[0].displayTime).toBeDefined();
  });
});

describe('POST /api/feedback', () => {
  beforeEach(() => {
    readAll.mockReturnValue([]);
    writeAll.mockReset();
  });

  it('returns 201 and persists valid feedback', async () => {
    const res = await POST(makeRequest('POST', { name: 'Bob', text: 'Great app' }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe('Bob');
    expect(data.text).toBe('Great app');
    expect(writeAll).toHaveBeenCalledOnce();
  });

  it('returns 400 when name is missing', async () => {
    const res = await POST(makeRequest('POST', { text: 'No name here' }));
    expect(res.status).toBe(400);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('returns 400 when text is missing', async () => {
    const res = await POST(makeRequest('POST', { name: 'Bob' }));
    expect(res.status).toBe(400);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('returns 400 when name exceeds 100 chars', async () => {
    const res = await POST(makeRequest('POST', { name: 'a'.repeat(101), text: 'ok' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when text exceeds 2000 chars', async () => {
    const res = await POST(makeRequest('POST', { name: 'Bob', text: 'a'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('returns 500 when write fails', async () => {
    writeAll.mockImplementation(() => { throw new Error('disk full'); });
    const res = await POST(makeRequest('POST', { name: 'Bob', text: 'ok' }));
    expect(res.status).toBe(500);
  });
});

describe('DELETE /api/feedback', () => {
  beforeEach(() => {
    readAll.mockReturnValue([
      { id: '1', name: 'Alice', text: 'Good', createdAt: new Date().toISOString() },
    ]);
    writeAll.mockReset();
  });

  it('returns 403 when Authorization header is absent', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }));
    expect(res.status).toBe(403);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('returns 403 when Authorization header is wrong', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }, { Authorization: 'Bearer wrong' }));
    expect(res.status).toBe(403);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('deletes item and returns success with valid auth', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }, { Authorization: `Bearer ${VALID_KEY}` }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(writeAll).toHaveBeenCalledWith([]);
  });

  it('returns 400 when id is missing', async () => {
    const res = await DELETE(makeRequest('DELETE', {}, { Authorization: `Bearer ${VALID_KEY}` }));
    expect(res.status).toBe(400);
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('returns 500 when write fails', async () => {
    writeAll.mockImplementation(() => { throw new Error('disk full'); });
    const res = await DELETE(makeRequest('DELETE', { id: '1' }, { Authorization: `Bearer ${VALID_KEY}` }));
    expect(res.status).toBe(500);
  });
});
