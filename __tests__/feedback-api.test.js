import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readAll, writeAll } from '../lib/store';
import { GET, POST, DELETE } from '../app/api/feedback/route.js';

vi.mock('../lib/store');
vi.mock('../lib/dateUtils', () => ({
  formatRelativeTime: (s) => s,
}));

const ADMIN = 'test-admin-key'; // matches vitest.config.js env

const makeRequest = (method, body, headers = {}) =>
  new Request(`http://localhost/api/feedback`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

describe('GET /api/feedback', () => {
  it('returns all feedback as JSON', async () => {
    readAll.mockReturnValue([{ id: '1', name: 'Alice', text: 'Hi', createdAt: '2024-01-01T00:00:00.000Z' }]);
    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(1);
    expect(data[0].name).toBe('Alice');
  });
});

describe('POST /api/feedback', () => {
  beforeEach(() => {
    readAll.mockReturnValue([]);
    writeAll.mockReset();
  });

  it('accepts valid input and returns 201', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice', text: 'Great app!' }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe('Alice');
    expect(writeAll).toHaveBeenCalledOnce();
  });

  it('rejects empty name with 400', async () => {
    const res = await POST(makeRequest('POST', { name: '', text: 'Great app!' }));
    expect(res.status).toBe(400);
  });

  it('rejects name over 100 chars with 400', async () => {
    const res = await POST(makeRequest('POST', { name: 'a'.repeat(101), text: 'Great app!' }));
    expect(res.status).toBe(400);
  });

  it('rejects text over 2000 chars with 400', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice', text: 'a'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('rejects missing fields with 400', async () => {
    const res = await POST(makeRequest('POST', { name: 'Alice' }));
    expect(res.status).toBe(400);
  });

  it('returns 500 when storage write fails', async () => {
    writeAll.mockImplementation(() => { throw new Error('disk full'); });
    const res = await POST(makeRequest('POST', { name: 'Alice', text: 'Great app!' }));
    expect(res.status).toBe(500);
  });
});

describe('DELETE /api/feedback', () => {
  beforeEach(() => {
    readAll.mockReturnValue([{ id: '1', name: 'Alice', text: 'Hi', createdAt: '2024-01-01' }]);
    writeAll.mockReset();
  });

  it('returns 403 with no Authorization header', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }));
    expect(res.status).toBe(403);
  });

  it('returns 403 with wrong Authorization token', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }, { Authorization: 'Bearer wrong-key' }));
    expect(res.status).toBe(403);
  });

  it('deletes entry and returns 200 with valid auth', async () => {
    const res = await DELETE(makeRequest('DELETE', { id: '1' }, { Authorization: `Bearer ${ADMIN}` }));
    expect(res.status).toBe(200);
    expect(writeAll).toHaveBeenCalledOnce();
  });

  it('returns 500 when storage write fails', async () => {
    writeAll.mockImplementation(() => { throw new Error('disk full'); });
    const res = await DELETE(makeRequest('DELETE', { id: '1' }, { Authorization: `Bearer ${ADMIN}` }));
    expect(res.status).toBe(500);
  });
});
