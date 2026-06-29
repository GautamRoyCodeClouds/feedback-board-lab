# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

This is a **deliberately flawed** Next.js training lab ("Vibe Coding vs Production Engineering"). The starter code contains 7 planted security/quality flaws that attendees must fix. Do not treat the existing bugs as correct behavior to preserve — the goal is to harden them.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm test         # Run Vitest tests (must be added by the lab attendee)
```

Node >= 18 required. No database — storage is a plain JSON file (`data/feedback.json`), which is git-ignored and seeded from `data/feedback.example.json` on first run.

## Architecture

```
app/
  layout.jsx              # Root layout
  page.jsx                # Client component — feedback form + list
  api/feedback/route.js   # Single API route: GET / POST / DELETE
lib/
  store.js                # File I/O: readAll() / writeAll(items) → data/feedback.json
data/
  feedback.json           # Runtime state (git-ignored)
  feedback.example.json   # Seed data (committed; contains a visible XSS entry)
```

Data flow: `page.jsx` fetches `/api/feedback` → `route.js` calls `lib/store.js` → reads/writes `data/feedback.json`.

## The 7 Flaws to Fix

| # | Location | Flaw | Fix |
|---|----------|------|-----|
| 1 | `app/api/feedback/route.js:5` | `ADMIN_KEY = 'sk-admin-12345'` hardcoded | Read from `process.env.ADMIN_KEY`; throw if missing |
| 2 | `app/api/feedback/route.js` POST | No input validation | Add `zod` schema: `name` ≤ 100 chars, `text` ≤ 2000 chars; return 400 on failure |
| 3 | `app/page.jsx:91` | `dangerouslySetInnerHTML` renders user text as HTML | Replace with `<p>{item.text}</p>` |
| 4 | `app/page.jsx:6` + `route.js` DELETE | `isAdmin = true` client-side; server trusts `body.isAdmin` | Remove client flag; server checks `Authorization` header against `process.env.ADMIN_KEY` |
| 5 | `route.js` POST + DELETE | `catch (e) {}` silently swallows write failures | Log error, return 500 |
| 6 | `route.js:17` | `formatRelativeTime` called but never defined or imported | Implement in `lib/dateUtils.js` or remove `displayTime` entirely |
| 7 | (missing) | No tests | Add Vitest tests in `__tests__/` covering 400 (bad input), 403 (no auth), 201 (success) |

## Lab Constraints

Only two new dependencies are permitted: **`zod`** (validation) and **`vitest`** (testing). Do not add others.

## CI Checks (`.github/workflows/ci.yml`)

CI runs on every PR and fails if:
- `sk-admin-12345` still appears anywhere in `app/` or `lib/`
- `dangerouslySetInnerHTML` still appears in `app/`
- `body.isAdmin` still appears in `app/api/`
- `npm test` fails

The `npm test` script must exist and pass before CI goes green (add it to `package.json` when installing Vitest).

## Security Rules (from `.cursorrules`)

- Validate all POST/PATCH/PUT bodies with zod before touching storage
- Read secrets from `process.env`; fail loudly if missing — never silently continue
- Auth checks go server-side only — never trust client-supplied roles or flags
- Never render user content with `dangerouslySetInnerHTML`
- Never swallow errors with empty `catch {}` — log and return an appropriate HTTP status
