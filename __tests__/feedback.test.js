import { describe, it, expect, beforeAll } from 'vitest';
import { POST, DELETE } from '../app/api/feedback/route';

function jsonRequest(method, body, headers = {}) {
  return new Request('http://localhost/api/feedback', {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe('POST /api/feedback — input validation', () => {
  it('rejects an empty name with 400', async () => {
    const res = await POST(jsonRequest('POST', { name: '', text: 'hi' }));
    expect(res.status).toBe(400);
  });

  it('rejects over-long text with 400', async () => {
    const res = await POST(jsonRequest('POST', { name: 'A', text: 'x'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('rejects malformed JSON with 400', async () => {
    const bad = new Request('http://localhost/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ not json',
    });
    const res = await POST(bad);
    expect(res.status).toBe(400);
  });

  it('accepts valid input with 201 and returns the created item', async () => {
    const res = await POST(jsonRequest('POST', { name: 'Test User', text: 'Great app!' }));
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.id).toBeTruthy();
    expect(data.name).toBe('Test User');
  });
});

describe('DELETE /api/feedback — server-side authorization', () => {
  beforeAll(() => {
    process.env.ADMIN_KEY = 'test-admin-key';
  });

  it('returns 403 when no Authorization header is sent', async () => {
    const res = await DELETE(jsonRequest('DELETE', { id: 'anything' }));
    expect(res.status).toBe(403);
  });

  it('returns 403 when the key is wrong', async () => {
    const res = await DELETE(jsonRequest('DELETE', { id: 'anything' }, { Authorization: 'Bearer wrong' }));
    expect(res.status).toBe(403);
  });
});
