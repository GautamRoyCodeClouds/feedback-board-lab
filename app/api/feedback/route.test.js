import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readAll, writeAll } from '../../../lib/store';

vi.mock('../../../lib/store', () => ({
  readAll: vi.fn(),
  writeAll: vi.fn(),
}));

describe('feedback route API', () => {
  let POST;
  let DELETE;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.ADMIN_KEY = 'test-admin-key';
    ({ POST, DELETE } = await import('./route'));
  });

  it('returns 400 for invalid input', async () => {
    readAll.mockReturnValue([]);

    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', text: '' }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid feedback payload.' });
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('returns 403 when auth is missing for delete', async () => {
    readAll.mockReturnValue([]);

    const request = new Request('http://localhost/api/feedback', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: '1' }),
    });

    const response = await DELETE(request);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Forbidden' });
    expect(writeAll).not.toHaveBeenCalled();
  });

  it('creates feedback and returns 201 for valid submit', async () => {
    readAll.mockReturnValue([]);
    writeAll.mockImplementation(() => {});

    const request = new Request('http://localhost/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', text: 'Great workshop' }),
    });

    const response = await POST(request);
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload).toMatchObject({
      name: 'Ada',
      text: 'Great workshop',
    });
    expect(payload.id).toBeTruthy();
    expect(payload.createdAt).toBeTruthy();
    expect(writeAll).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ name: 'Ada' })]));
  });
});
