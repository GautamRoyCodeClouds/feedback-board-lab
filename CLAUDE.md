# CLAUDE.md

Guidance for working in this repository.

## What this project is

**Feedback Board** — a tiny Next.js 14 (App Router) + React training lab from CodeClouds.
It is an **intentionally flawed starter** used for the "Vibe Coding vs Production
Engineering" exercise. The shipped `main` branch deliberately contains 7 planted
production bugs; the lab task is to harden them into production-ready code.

> ⚠️ The starter code is deliberately insecure. Do not deploy it or reuse it as a
> reference. It exists only to be fixed.

## Architecture

- **Framework:** Next.js 14 App Router, React 18 client components under `app/`.
- **Storage:** No database. Feedback persists to `data/feedback.json` via
  `lib/store.js` (`readAll` / `writeAll`). On first run, `lib/store.js` seeds
  `data/feedback.json` from the committed `data/feedback.example.json`.
  `data/feedback.json` is git-ignored runtime state.
- **API:** A single route — `app/api/feedback/route.js` — exposing `GET` (list),
  `POST` (create), `DELETE` (remove by id).
- **UI:** `app/page.jsx` is the whole UI (form + list). `app/layout.jsx` is the shell.
- **Runtime:** Node.js >= 18 (Next dev/build/start). Runs fully offline.

## Key files

| File | Responsibility |
|------|----------------|
| `app/api/feedback/route.js` | The only API route — GET/POST/DELETE handlers |
| `app/page.jsx` | Client UI: submit form + feedback list + delete |
| `app/layout.jsx` | Root HTML shell + metadata |
| `lib/store.js` | JSON-file persistence (`readAll`/`writeAll`, seeding) |
| `data/feedback.example.json` | Seed data (committed) |
| `data/feedback.json` | Runtime data (git-ignored, auto-seeded) |
| `.cursorrules` | Standing engineering guardrails for the lab (authoritative) |

## Lab guardrails (from `.cursorrules` — always apply)

1. **No new dependencies** without asking. Exceptions pre-approved for this lab:
   `zod` (validation) and `vitest` (tests) only.
2. **Validate all API inputs** with zod; return **400** on failure. `name` and `text`
   need min/max length constraints (`name` <= 100, `text` <= 2000).
3. **Never hardcode secrets** — read from `process.env`. Fail loudly if missing.
4. **Authorization is server-side** — never trust client flags like `body.isAdmin`.
   Compare an `Authorization` header against `process.env.ADMIN_KEY`; return **403**.
5. **Never render user content with `dangerouslySetInnerHTML`** — plain text only.
6. **Every behaviour change needs a Vitest test** (happy path + main error cases).
7. **Never swallow errors** in empty `catch {}` — log and return a proper **500**.
8. **Ask before destructive actions** (deleting files/data, migrations).

## The 7 planted flaws (the lab's work)

1. Hardcoded secret `sk-admin-12345` in `route.js` → read from `process.env.ADMIN_KEY`.
2. No input validation on POST → validate with zod, return 400.
3. Stored XSS via `dangerouslySetInnerHTML` in `page.jsx` → render plain text.
4. Client-only authorization (`isAdmin = true` in browser; DELETE trusts `body.isAdmin`)
   → enforce server-side via `Authorization` header, return 403.
5. Silent failures — empty `catch (e) {}` around writes → log + return 500.
6. Hallucination artifact — `formatRelativeTime()` referenced but never defined →
   implement `lib/dateUtils.js` (no new dependency) or remove `displayTime`.
7. No tests → add Vitest tests (invalid input → 400, missing auth → 403, valid → 201).

## Commands

```bash
npm install        # install deps
npm run dev        # dev server at http://localhost:3000
npm run build      # production build
npm start          # serve production build
npm test           # Vitest (added during the lab)
```

## CI (`.github/workflows/ci.yml`, runs on pull_request)

CI fails the PR unless:
- `npm test` passes,
- no `sk-admin-12345` string remains in `app/` or `lib/`,
- no `dangerouslySetInnerHTML` remains in `app/`,
- no `body.isAdmin` remains in `app/api`.

Keep these green when finishing the lab work.

## Conventions

- Match the existing code style (plain JS modules, inline styles in JSX, no CSS files).
- Do not introduce a database or extra dependencies beyond `zod` / `vitest`.
- Read the diff line-by-line before considering work done (lab "Definition of Done").
