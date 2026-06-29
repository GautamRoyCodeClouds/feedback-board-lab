# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A **Next.js 14 (App Router)** training lab. The starter code is **intentionally insecure and broken** — the lab goal is to harden it into production-quality code. Do not treat the existing code as a reference for correct patterns.

## Commands

```bash
npm run dev      # start dev server at http://localhost:3000
npm run build    # production build
npm test         # run Vitest tests (once added)
npx vitest run __tests__/feedback.test.js   # run a single test file
```

## Architecture

```
app/
  layout.jsx               # Root layout (server component)
  page.jsx                 # Feedback UI — form + list ('use client')
  api/feedback/route.js    # Single API route: GET / POST / DELETE
lib/
  store.js                 # readAll() / writeAll() — JSON file I/O
data/
  feedback.json            # Runtime storage (git-ignored, seeded from example on first run)
  feedback.example.json    # Committed seed data
__tests__/                 # Vitest tests go here (does not exist yet — must be created)
```

The only persistence layer is `data/feedback.json` — no database. `lib/store.js` seeds it from `feedback.example.json` on first run if the file is absent.

## Dependency constraints

**Only two new dependencies are permitted:** `zod` (validation) and `vitest` (tests). Do not add anything else without explicit user approval.

## Standing rules (from .cursorrules — always enforce)

1. **Secrets from env only** — read via `process.env.ADMIN_KEY`; throw/500 if missing at runtime. Never commit literal secret strings.
2. **Validate all API inputs with zod** — validate POST body before touching storage; return `{ error: result.error.flatten() }` with status 400 on failure. `name` ≤ 100 chars, `text` ≤ 2000 chars.
3. **No `dangerouslySetInnerHTML` on user content** — render feedback text as `<p>{value}</p>`, never as raw HTML.
4. **Authorization server-side only** — DELETE must check `Authorization: Bearer <token>` header against `process.env.ADMIN_KEY`. Never trust `body.isAdmin` or any client-supplied role flag.
5. **No silent catch blocks** — always log the error and return a 500 response; never `catch (e) {}`.
6. **Tests required** — any new or modified API behaviour needs a Vitest test in `__tests__/` covering the happy path and error cases (400 for bad input, 403 for missing auth).
7. **Ask before destructive actions** — deleting files, wiping data, or any irreversible operation requires explicit user confirmation first.


## The 7 planted flaws (lab targets)

| # | Location | Flaw |
|---|----------|------|
| 1 | `route.js:5` | `ADMIN_KEY` hardcoded in source |
| 2 | `route.js:29` | No input validation on POST |
| 3 | `page.jsx:91` | Stored XSS via `dangerouslySetInnerHTML` |
| 4 | `page.jsx:6` + `route.js:49` | `isAdmin = true` on client; server trusts `body.isAdmin` |
| 5 | `route.js:39-41` | Silent `catch (e) {}` around writes |
| 6 | `route.js:17` | `formatRelativeTime` called but never defined |
| 7 | _(missing)_ | No tests |
