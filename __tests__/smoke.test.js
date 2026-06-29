import { test, expect } from 'vitest';

// Pipeline smoke test only — NOT the lab solution.
// Real submissions add Vitest tests for the API route (validation, authz).
test('CI pipeline smoke test', () => {
  expect(1 + 1).toBe(2);
});
