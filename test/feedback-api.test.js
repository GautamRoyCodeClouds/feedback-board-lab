import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('../lib/store', () => ({
  readAll: vi.fn(),
  writeAll: vi.fn(),
}));

import * as feedbackRoute from '../app/api/feedback/route';
import { readAll, writeAll } from '../lib/store';

function makeRequest(body, headers = {}) {
  return {
    json: async () => body,
    headers: {
      get: (name) => headers[name.toLowerCase()] || null,
    },
  };
}

describe('feedback API route handlers', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 for invalid POST payload', async () => {
    const request = makeRequest({ name: '', text: '' });
    const response = await feedbackRoute.POST(request);

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe('Invalid input');
    expect(body.details).toBeInstanceOf(Array);
  });

  it('returns 201 for valid POST payload and saves the item', async () => {
    readAll.mockReturnValue([]);
    const request = makeRequest({ name: 'Test user', text: 'Nice app!' });

    const response = await feedbackRoute.POST(request);
    expect(response.status).toBe(201);

    const responseBody = await response.json();
    expect(responseBody.name).toBe('Test user');
    expect(responseBody.text).toBe('Nice app!');
    expect(writeAll).toHaveBeenCalledTimes(1);
  });

  it('returns 403 for DELETE with missing authorization', async () => {
    const request = makeRequest({ id: '123' });
    const response = await feedbackRoute.DELETE(request);

    expect(response.status).toBe(403);
  });

  it('returns 403 for DELETE with invalid authorization', async () => {
    const request = makeRequest({ id: '123' }, { authorization: 'Bearer wrong-key' });
    const response = await feedbackRoute.DELETE(request);

    expect(response.status).toBe(403);
  });

  it('returns 200 for DELETE with valid authorization', async () => {
    const originalEnv = process.env.ADMIN_KEY;
    process.env.ADMIN_KEY = 'test-key';

    readAll.mockReturnValue([
      { id: '123', name: 'Alice', text: 'Hello', createdAt: new Date().toISOString() },
    ]);
    const request = makeRequest(
      { id: '123' },
      { authorization: 'Bearer test-key' }
    );

    const response = await feedbackRoute.DELETE(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(writeAll).toHaveBeenCalledWith([]);

    process.env.ADMIN_KEY = originalEnv;
  });
});
