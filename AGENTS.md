# Agent Instructions for Feedback Board Lab

This repository is a small Next.js 14 app router project with a deliberately insecure feedback board backend. The goal is to harden the app and make it production-ready while preserving the lab constraints.

## Core facts
- Framework: `Next.js 14` with `app/` router and React components.
- Data store: `data/feedback.json` via `lib/store.js`.
- API surface: `app/api/feedback/route.js` handles `GET`, `POST`, and `DELETE`.
- No database, no native modules, no production deployment expected.
- This repo is intentionally flawed for training. See `README.md` for lab goals.

## Build and test commands
- `npm install` to install dependencies.
- `npm run dev` to run locally.
- `npm test` to run Vitest.

## Important constraints
- Only approved new dependencies are `zod` and `vitest` for this lab.
- Do not add or install unapproved packages without explicit user permission.
- Do not commit secrets. Read `ADMIN_KEY` from `process.env.ADMIN_KEY`.
- Do not trust client-supplied authorization values like `body.isAdmin`.

## Lab-specific rules
- Validate all API inputs server-side with `zod`.
- Return `400` for invalid POST requests.
- Enforce auth in the DELETE handler using an `Authorization` header and `process.env.ADMIN_KEY`; return `403` if invalid.
- Never render user content with `dangerouslySetInnerHTML`.
- Do not swallow errors with empty `catch` blocks; log and return an error response.
- Add Vitest tests for any API behavior changes in `__tests__/`.

## Useful files
- `README.md` — lab instructions and production-fix checklist.
- `.cursorrules` — standing repo rules for AI-driven fixes.
- `.github/workflows/ci.yml` — automated checks that enforce no hardcoded secret, no `dangerouslySetInnerHTML`, and no client-trusted auth.

## When editing
- Keep instructions minimal and actionable.
- Link to repo docs rather than duplicating full content.
- Preserve the intentional lab context: this repo is a training exercise, not a production app.
