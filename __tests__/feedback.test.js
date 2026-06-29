import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('../lib/store', () => ({
  readAll: vi.fn(() => []),
  writeAll: vi.fn(),
}));

import { POST, DELETE } from '../app/api/feedback/route';
import { readAll, writeAll } from '../lib/store';

function makeRequest(method, body, headers = {}) {
  return new Request('http://localhost/api/feedback', {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('POST /api/feedback', () => {
  beforeEach(() => {
    readAll.mockReturnValue([]);
    writeAll.mockReset();
  });

  it('returns 400 when name is missing', async () => {
    const res = await POST(makeRequest('POST', { text: 'Hello' }));
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.errors.name).toBeDefined();
  });

  it('returns 400 when text is missing', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice' }));
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.errors.text).toBeDefined();
  });

  it('returns 400 when name exceeds 100 characters', async () => {
    const res = await POST(makeRequest('POST', { name: 'a'.repeat(101), text: 'Hello' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when text exceeds 2000 characters', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice', text: 'a'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('returns 201 with the saved item on valid input', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice', text: 'Great app!' }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe('Alice');
    expect(data.text).toBe('Great app!');
    expect(writeAll).toHaveBeenCalledOnce();
  });
});

describe('DELETE /api/feedback', () => {
  beforeEach(() => {
    readAll.mockReturnValue([
      { id: '1', name: 'Alice', text: 'Hi', createdAt: new Date().toISOString() },
    ]);
    writeAll.mockReset();
  });

  it('returns 403 when Authorization header is missing', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }));
    expect(res.status).toBe(403);
  });

  it('returns 403 when token is wrong', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }, { Authorization: 'Bearer wrong' }));
    expect(res.status).toBe(403);
  });

  it('deletes the item and returns 200 with a valid token', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }, { Authorization: 'Bearer test-secret' }));
    expect(res.status).toBe(200);
    expect(writeAll).toHaveBeenCalledWith([]);
  });
});
