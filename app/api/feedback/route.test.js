import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST, DELETE } from './route';
import { readAll, writeAll } from '../../../lib/store';
import { NextResponse } from 'next/server';

vi.mock('../../../lib/store', () => ({
  readAll: vi.fn(),
  writeAll: vi.fn(),
}));

describe('Feedback API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ADMIN_KEY = 'test-admin-key';
  });

  describe('POST /api/feedback', () => {
    it('should return 400 if input is invalid', async () => {
      const req = {
        json: async () => ({ name: '', text: '' }), // invalid: min(1)
      };
      const res = await POST(req);
      expect(res.status).toBe(400);
    });

    it('should return 201 if input is valid', async () => {
      const req = {
        json: async () => ({ name: 'John Doe', text: 'Great app!' }),
      };
      readAll.mockReturnValue([]);
      writeAll.mockImplementation(() => {});

      const res = await POST(req);
      expect(res.status).toBe(201);
      expect(writeAll).toHaveBeenCalled();
    });
  });

  describe('DELETE /api/feedback', () => {
    it('should return 403 if Authorization header is missing', async () => {
      const req = {
        headers: new Map(),
        json: async () => ({ id: '123' }),
      };
      const res = await DELETE(req);
      expect(res.status).toBe(403);
    });

    it('should return 403 if Authorization header is wrong', async () => {
      const req = {
        headers: new Map([['Authorization', 'Bearer wrong-key']]),
        json: async () => ({ id: '123' }),
      };
      const res = await DELETE(req);
      expect(res.status).toBe(403);
    });

    it('should return 200 if Authorization header is correct', async () => {
      const req = {
        headers: new Map([['Authorization', 'Bearer test-admin-key']]),
        json: async () => ({ id: '123' }),
      };
      readAll.mockReturnValue([{ id: '123' }]);
      writeAll.mockImplementation(() => {});

      const res = await DELETE(req);
      expect(res.status).toBe(200);
      expect(writeAll).toHaveBeenCalled();
    });
  });
});
