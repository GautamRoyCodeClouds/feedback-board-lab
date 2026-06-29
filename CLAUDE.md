# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

This is an **intentionally flawed** Next.js Feedback Board used as a training lab ("Vibe Coding vs Production Engineering"). The starter code contains 7 planted security/quality flaws. The goal on the `production-hardening` branch is to fix all of them.

**Do not deploy this app or use any code here as a reference for real applications.**

## Commands

```bash
npm install       # install dependencies
npm run dev       # start dev server at http://localhost:3000
npm run build     # production build
npm test          # run Vitest tests (must be added as part of the lab)
```

Node.js >= 18 required.

## Architecture

**Stack:** Next.js 14 App Router, React 18, no database.

**Data flow:** All feedback is persisted to `data/feedback.json` via `lib/store.js`, which exposes `readAll()` and `writeAll(items)`. The file is git-ignored; on first run it is seeded from `data/feedback.example.json`.

**API surface:** A single Next.js route at `app/api/feedback/route.js` handles:
- `GET` — returns all feedback (with a broken `formatRelativeTime` guard)
- `POST` — writes a new feedback entry (no validation)
- `DELETE` — deletes by `id` (trusts `body.isAdmin` from the client)

**Frontend:** `app/page.jsx` is a single client component (`'use client'`) that fetches from the API and renders the list. It uses `dangerouslySetInnerHTML` for feedback text (the visible XSS flaw).

## The 7 Planted Flaws

| # | Location | Flaw |
|---|----------|------|
| 1 | `app/api/feedback/route.js:5` | `ADMIN_KEY = "sk-admin-12345"` hardcoded |
| 2 | `app/api/feedback/route.js:24–43` | No input validation on POST (name/text) |
| 3 | `app/page.jsx:91` | `dangerouslySetInnerHTML` renders user text as HTML |
| 4 | `app/page.jsx:6` + `route.js:50` | `isAdmin=true` in client; DELETE trusts `body.isAdmin` |
| 5 | `app/api/feedback/route.js:39–41,57–59` | Empty `catch (e) {}` silently swallows write errors |
| 6 | `app/api/feedback/route.js:17` | `formatRelativeTime` called but never defined or imported |
| 7 | (missing) | No tests exist |

## Standing Rules (from `.cursorrules`)

These apply to all changes in this repo:

- **No new dependencies** without asking first. Only `zod` (validation) and `vitest` (tests) are pre-approved.
- **Validate all API inputs with zod** — return `{ error: result.error.flatten() }` with status 400 on failure. `name` max 100 chars, `text` max 2000 chars.
- **No hardcoded secrets** — read from `process.env`; throw/500 if missing at runtime.
- **Auth server-side only** — check `Authorization` header against `process.env.ADMIN_KEY`; never trust client-supplied roles.
- **No `dangerouslySetInnerHTML` on user content** — use plain text nodes.
- **Every behaviour change needs a Vitest test** in `__tests__/` covering happy path + rejection cases.
- **No silent `catch {}`** — log the error and return a 500 response.
- **Ask before any destructive action** (deleting files, running migrations, etc.).

## CI

GitHub Actions runs on every pull request (`.github/workflows/ci.yml`). Checks:
1. `npm test` — Vitest suite must pass
2. No `sk-admin-12345` in `app/` or `lib/`
3. No `dangerouslySetInnerHTML` in `app/`
4. No `body.isAdmin` in `app/api/`

PRs should target `GautamRoyCodeClouds/feedback-board-lab` (base: `main`), titled `[Your Name] Production hardening`.
