import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    env: {
      ADMIN_KEY: 'test-admin-key',
    },
  },
});
