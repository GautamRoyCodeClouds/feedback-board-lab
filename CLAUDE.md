# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands
- Development: `npm run dev`
- All Tests: `npm test`
- Single Test: `npx vitest run <path-to-test-file>`

## Architecture
- **Framework**: Next.js 14 (App Router) with React client components.
- **Storage**: Flat-file JSON storage (`data/feedback.json`) managed via `lib/store.js` (`readAll`/`writeAll`).
- **API**: Single route at `app/api/feedback/route.js` handling GET, POST, and DELETE.
- **Validation**: Server-side schema validation using `zod`.
- **Testing**: Unit tests for API routes using `vitest`.

## Critical Guardrails
- **Dependencies**: No new dependencies allowed without explicit permission. Only `zod` and `vitest` are pre-approved.
- **Input Validation**: All API inputs must be validated with a `zod` schema. Return `400` on failure.
- **Secrets**: Never hardcode secrets. Use `process.env` and fail loudly (throw/500) if missing.
- **Authorization**: Enforce auth server-side (e.g., check `Authorization` header against `process.env.ADMIN_KEY`). Return `403` on failure.
- **XSS Prevention**: Never use `dangerouslySetInnerHTML` for user-supplied content; render as plain text.
- **Error Handling**: No empty `catch` blocks. Log errors and return a `500` response.
- **Testing**: Every behavioral change must be accompanied by a Vitest test covering both happy and error paths.
