# Feedback Board Production Hardening — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Take the intentionally-flawed Feedback Board starter and harden all 7 planted flaws into production-ready code, with passing Vitest tests and green CI.

**Architecture:** Single Next.js 14 App Router route (`app/api/feedback/route.js`) backed by a JSON file store (`lib/store.js`). Hardening keeps the same surface: validate inputs server-side with zod, enforce admin auth via an `Authorization` header against `process.env.ADMIN_KEY`, render user content as plain text, surface write errors as 500s, implement the missing date helper, and cover the API with Vitest.

**Tech Stack:** Next.js 14, React 18, Node >= 18, **zod** (validation), **vitest** (tests). No other new dependencies (per `.cursorrules`).

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `package.json` | Modify | Add `zod` + `vitest` deps, `test` script |
| `.env.example` | Create | Documents `ADMIN_KEY` (committed, no real secret) |
| `.env.local` | Create (git-ignored) | Local `ADMIN_KEY` for dev |
| `.gitignore` | Verify/Modify | Ensure `.env.local` is ignored |
| `lib/dateUtils.js` | Create | `formatRelativeTime(iso)` helper (Flaw #6) |
| `lib/validation.js` | Create | zod `feedbackSchema` (Flaw #2) |
| `app/api/feedback/route.js` | Modify | Flaws #1, #2, #4, #5, #6 |
| `app/page.jsx` | Modify | Flaws #3, #4 |
| `vitest.config.js` | Create | Node test environment |
| `__tests__/feedback.test.js` | Create | API route tests (Flaw #7) |

> **Pre-req for execution:** before Task 1, create a `.env.local` containing
> `ADMIN_KEY=sk-admin-12345` (any value) so the dev server and tests can read it.

---

### Task 1: Add dependencies and test scaffolding

**Files:**
- Modify: `package.json`
- Create: `vitest.config.js`

- [ ] **Step 1: Add deps + test script to `package.json`**

Replace the file contents with:

```json
{
  "name": "feedback-board",
  "private": true,
  "version": "0.1.0",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "vitest run"
  },
  "dependencies": {
    "next": "^14",
    "react": "^18",
    "react-dom": "^18",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Step 2: Create `vitest.config.js`**

```js
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['__tests__/**/*.test.js'],
  },
});
```

- [ ] **Step 3: Install**

Run: `npm install`
Expected: completes, adds `zod` and `vitest` to `node_modules`.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json vitest.config.js
git commit -m "chore: add zod and vitest with test scaffolding"
```

---

### Task 2: Environment config for the admin secret (Flaw #1)

**Files:**
- Create: `.env.example`
- Create: `.env.local` (git-ignored — created in pre-req)
- Modify: `.gitignore`

- [ ] **Step 1: Create `.env.example`**

```
# Admin key used to authorize DELETE requests.
# Copy this file to .env.local and set a real value. Never commit .env.local.
ADMIN_KEY=replace-with-a-strong-secret
```

- [ ] **Step 2: Ensure `.env.local` is git-ignored**

Confirm `.gitignore` contains a line matching env files. If not present, add:

```
.env*.local
```

Run: `git check-ignore .env.local`
Expected: prints `.env.local` (meaning it is ignored).

- [ ] **Step 3: Commit**

```bash
git add .env.example .gitignore
git commit -m "feat: document ADMIN_KEY via .env.example (Flaw #1)"
```

---

### Task 3: Date helper (Flaw #6)

**Files:**
- Create: `lib/dateUtils.js`
- Test: `__tests__/feedback.test.js` (date cases added in Task 7)

- [ ] **Step 1: Create `lib/dateUtils.js`**

```js
// Formats an ISO timestamp as a short relative string, e.g. "3 hours ago".
// No external dependency — pure JS (Flaw #6: the missing hallucinated helper).
export function formatRelativeTime(iso) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const seconds = Math.round((Date.now() - then) / 1000);
  if (seconds < 0) return 'just now';

  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [name, secs] of units) {
    const value = Math.floor(seconds / secs);
    if (value >= 1) return `${value} ${name}${value === 1 ? '' : 's'} ago`;
  }
  return 'just now';
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/dateUtils.js
git commit -m "feat: implement formatRelativeTime helper (Flaw #6)"
```

---

### Task 4: Validation schema (Flaw #2)

**Files:**
- Create: `lib/validation.js`

- [ ] **Step 1: Create `lib/validation.js`**

```js
import { z } from 'zod';

// Flaw #2: validate POST input server-side. name <= 100, text <= 2000, both required.
export const feedbackSchema = z.object({
  name: z.string().trim().min(1, 'name is required').max(100, 'name too long'),
  text: z.string().trim().min(1, 'text is required').max(2000, 'text too long'),
});
```

- [ ] **Step 2: Commit**

```bash
git add lib/validation.js
git commit -m "feat: add zod feedback schema (Flaw #2)"
```

---

### Task 5: Harden the API route (Flaws #1, #2, #4, #5, #6)

**Files:**
- Modify: `app/api/feedback/route.js`
- Test: `__tests__/feedback.test.js` (Task 7)

- [ ] **Step 1: Replace `app/api/feedback/route.js` entirely**

```js
import { NextResponse } from 'next/server';
import { readAll, writeAll } from '../../../lib/store';
import { formatRelativeTime } from '../../../lib/dateUtils';
import { feedbackSchema } from '../../../lib/validation';

// Flaw #4: server-side authorization. Compares the Authorization header against
// the secret in process.env. Returns true only on an exact match.
function isAuthorized(request) {
  const adminKey = process.env.ADMIN_KEY;
  if (!adminKey) {
    // Flaw #1: fail loudly if the secret is not configured, never silently allow.
    throw new Error('ADMIN_KEY is not configured');
  }
  const header = request.headers.get('authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '');
  return token === adminKey;
}

export function GET() {
  const items = readAll();
  const formatted = items.map((item) => ({
    ...item,
    displayTime: formatRelativeTime(item.createdAt), // Flaw #6: real helper now
  }));
  return NextResponse.json(formatted);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Flaw #2: validate before touching storage.
  const result = feedbackSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.flatten() }, { status: 400 });
  }

  const newItem = {
    id: Date.now().toString(),
    name: result.data.name,
    text: result.data.text,
    createdAt: new Date().toISOString(),
  };

  const items = readAll();
  items.push(newItem);

  // Flaw #5: surface write failures as 500, never report false success.
  try {
    writeAll(items);
  } catch (err) {
    console.error('[feedback] write failed on POST:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json(newItem, { status: 201 });
}

export async function DELETE(request) {
  // Flaw #4: enforce auth server-side; no trust in client-supplied flags.
  let authorized;
  try {
    authorized = isAuthorized(request);
  } catch (err) {
    console.error('[feedback] auth misconfigured:', err);
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
  }
  if (!authorized) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!body || typeof body.id !== 'string') {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const items = readAll();
  const updated = items.filter((item) => item.id !== body.id);

  // Flaw #5: same — surface delete-write failures.
  try {
    writeAll(updated);
  } catch (err) {
    console.error('[feedback] write failed on DELETE:', err);
    return NextResponse.json({ error: 'Storage error' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Verify no banned strings remain**

Run: `grep -rn "sk-admin-12345\|body.isAdmin" app lib`
Expected: no output (exit non-zero).

- [ ] **Step 3: Commit**

```bash
git add app/api/feedback/route.js
git commit -m "fix: harden API route — env secret, validation, server authz, error handling (Flaws #1,#2,#4,#5,#6)"
```

---

### Task 6: Harden the UI (Flaws #3, #4)

**Files:**
- Modify: `app/page.jsx`

- [ ] **Step 1: Replace `app/page.jsx` entirely**

```jsx
'use client';

import { useState, useEffect } from 'react';

export default function FeedbackPage() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');

  async function loadFeedback() {
    const res = await fetch('/api/feedback');
    const data = await res.json();
    setFeedbackList(data);
  }

  useEffect(() => {
    loadFeedback();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus('Submitting...');
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, text }),
    });
    if (!res.ok) {
      setStatus('Submission failed — check your input.');
      return;
    }
    setName('');
    setText('');
    setStatus('Submitted!');
    loadFeedback();
  }

  async function handleDelete(id) {
    // Flaw #4: no client-trusted auth. The admin supplies the key, sent as a
    // bearer token; the server validates it against process.env.ADMIN_KEY.
    const key = window.prompt('Enter admin key to delete:');
    if (!key) return;
    const res = await fetch('/api/feedback', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ id }),
    });
    if (res.status === 403) {
      window.alert('Forbidden — wrong admin key.');
      return;
    }
    loadFeedback();
  }

  return (
    <div>
      <h2>Submit Feedback</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '500px' }}>
        <input
          type="text"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <textarea
          placeholder="Your feedback"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <button type="submit" style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
          Submit
        </button>
        {status && <p style={{ color: 'green' }}>{status}</p>}
      </form>

      <h2 style={{ marginTop: '2rem' }}>All Feedback</h2>
      {feedbackList.length === 0 && <p>No feedback yet.</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {feedbackList.map((item) => (
          <li
            key={item.id}
            style={{
              border: '1px solid #ccc',
              borderRadius: '4px',
              padding: '1rem',
              marginBottom: '1rem',
            }}
          >
            <strong>{item.name}</strong>
            <span style={{ color: '#888', marginLeft: '1rem', fontSize: '0.85rem' }}>
              {item.displayTime || item.createdAt}
            </span>
            {/* Flaw #3: render user content as plain text, never raw HTML. */}
            <p>{item.text}</p>
            <button
              onClick={() => handleDelete(item.id)}
              style={{ background: '#c00', color: '#fff', border: 'none', padding: '0.25rem 0.75rem', cursor: 'pointer', borderRadius: '3px' }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Verify no `dangerouslySetInnerHTML` remains**

Run: `grep -rn "dangerouslySetInnerHTML" app`
Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add app/page.jsx
git commit -m "fix: render feedback as plain text + remove client-trusted admin (Flaws #3,#4)"
```

---

### Task 7: API tests (Flaw #7)

**Files:**
- Create: `__tests__/feedback.test.js`

- [ ] **Step 1: Write the failing tests**

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the file store so tests never touch disk.
const store = { items: [] };
vi.mock('../lib/store', () => ({
  readAll: () => store.items,
  writeAll: (next) => { store.items = next; },
}));

const ADMIN_KEY = 'test-admin-key';

function jsonRequest(method, body, headers = {}) {
  return new Request('http://localhost/api/feedback', {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

let route;
beforeEach(async () => {
  store.items = [];
  process.env.ADMIN_KEY = ADMIN_KEY;
  vi.resetModules();
  route = await import('../app/api/feedback/route.js');
});

describe('POST /api/feedback', () => {
  it('rejects invalid input with 400', async () => {
    const res = await route.POST(jsonRequest('POST', { name: '', text: '' }));
    expect(res.status).toBe(400);
  });

  it('rejects over-long text with 400', async () => {
    const res = await route.POST(jsonRequest('POST', { name: 'A', text: 'x'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('accepts valid input with 201 and stores it', async () => {
    const res = await route.POST(jsonRequest('POST', { name: 'Dana', text: 'Nice!' }));
    expect(res.status).toBe(201);
    const created = await res.json();
    expect(created.name).toBe('Dana');
    expect(store.items).toHaveLength(1);
  });
});

describe('DELETE /api/feedback', () => {
  it('returns 403 without a valid admin key', async () => {
    store.items = [{ id: '1', name: 'A', text: 'b', createdAt: '2024-01-01T00:00:00Z' }];
    const res = await route.DELETE(jsonRequest('DELETE', { id: '1' }));
    expect(res.status).toBe(403);
    expect(store.items).toHaveLength(1);
  });

  it('deletes with a valid admin key', async () => {
    store.items = [{ id: '1', name: 'A', text: 'b', createdAt: '2024-01-01T00:00:00Z' }];
    const res = await route.DELETE(
      jsonRequest('DELETE', { id: '1' }, { Authorization: `Bearer ${ADMIN_KEY}` }),
    );
    expect(res.status).toBe(200);
    expect(store.items).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Run tests to verify they pass**

Run: `npm test`
Expected: all 5 tests PASS.

- [ ] **Step 3: Commit**

```bash
git add __tests__/feedback.test.js
git commit -m "test: cover API route — 400 on invalid, 403 without auth, 201 on valid (Flaw #7)"
```

---

### Task 8: Full verification

- [ ] **Step 1: Run the test suite**

Run: `npm test`
Expected: all tests pass.

- [ ] **Step 2: Reproduce CI grep gates locally**

Run:
```bash
grep -rn "sk-admin-12345" app lib; echo "secret exit: $?"
grep -rn "dangerouslySetInnerHTML" app; echo "xss exit: $?"
grep -rn "body.isAdmin" app/api; echo "isAdmin exit: $?"
```
Expected: each grep prints nothing and exits non-zero (no matches) — CI gates pass.

- [ ] **Step 3: Build smoke check**

Run: `npm run build`
Expected: build succeeds with no errors.

---

## Self-Review

**Spec coverage** — every README flaw maps to a task:
- Flaw #1 (hardcoded secret) → Task 2 + Task 5 (`process.env.ADMIN_KEY`, throws if missing)
- Flaw #2 (no validation) → Task 4 + Task 5 (zod, 400)
- Flaw #3 (stored XSS) → Task 6 (`<p>{item.text}</p>`)
- Flaw #4 (client authz) → Task 5 (server `Authorization` check, 403) + Task 6 (removed `isAdmin`)
- Flaw #5 (silent failures) → Task 5 (log + 500)
- Flaw #6 (hallucination) → Task 3 + Task 5 (real `formatRelativeTime`)
- Flaw #7 (no tests) → Task 1 + Task 7 (Vitest)

**CI gates** — Task 8 reproduces all three grep checks plus `npm test`.

**Type consistency** — `feedbackSchema`, `formatRelativeTime`, `readAll`/`writeAll`,
and the `isAuthorized` helper names are used identically across tasks.

**Dependency constraint** — only `zod` + `vitest` added (per `.cursorrules`).
