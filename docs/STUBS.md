# Stubs & deferred work

Anything in this repo marked `TODO(stub):` is listed here. Each entry says
what's currently fake/deferred, where in the code, and what the real
implementation requires.

## Auth (Phase 4)
- `apps/web/src/app/sign-in/page.tsx`, `sign-up/page.tsx`
- `apps/web/src/lib/session.ts` — currently returns anonymous-only sessions.
- **To finish:** wire `next-auth` (v5) with email magic link + Google + GitHub
  providers. Create `users` and `sessions` tables in Postgres via Drizzle.
  Update `currentSession()` to read the Auth.js session.

## Stripe billing (Phase 4)
- Pricing page exists; checkout flow does not.
- **To finish:** add `/api/stripe/checkout`, `/api/stripe/webhook`, customer
  portal route, and a `subscriptions` table. Test mode is fine for v1.

## Cloud import (Phase 6)
- "Import from Drive/Dropbox" buttons not yet rendered.
- **To finish:** OAuth dance for each provider, then push the chosen file
  through the same upload-URL endpoint.

## i18n (Phase 6)
- All copy is hard-coded English.
- **To finish:** install `next-intl`, extract strings to message catalogs,
  add `/en` and `/es` locale routes.

## Tool quality / fidelity
- **PDF → Word/PowerPoint/Excel** (`apps/worker/src/handlers/pdf-to-office.ts`):
  uses LibreOffice's `writer_pdf_import` filter. Output quality varies; for
  scanned PDFs the user really wants OCR first. Document this on each tool
  page when we polish.
- **Edit PDF** (`apps/worker/src/handlers/edit.ts`): annotations + shapes
  only. True text editing (re-flow, font replacement) is out of scope until
  re-prioritized.
- **Sign PDF**: image stamping only. Cryptographic e-signatures (PAdES)
  deferred — needs a CA and certificate handling.
- **HTML → PDF**: Playwright import is dynamic; add `playwright` and the
  Chromium download to the worker image when this tool ships.

## Infra
- **Cleanup sweeper**: `listExpired()` exists in `packages/shared/src/storage.ts`
  but isn't scheduled. Set it up as a BullMQ repeatable job (every 15 min)
  before launch, plus rely on bucket lifecycle rules as the primary mechanism.
- **Metrics endpoint**: `/api/metrics` not yet wired. Add `prom-client` and
  expose default counters + per-tool durations.

## Worker image
- Worker Dockerfile (`infra/docker/worker.Dockerfile`) is correct for Phase 5
  needs (LibreOffice, gs, qpdf, tesseract). Image is ~2 GB. Phase 5E split
  into `worker-light` and `worker-office` if startup time becomes painful.

## Tests
- Unit tests cover pdf-lib-only tools (merge, pages, jpg-to-pdf, validate).
- E2E tests not yet written. One Playwright test per tool is the bar before
  declaring DoD.

## Known issues
- The HTML→PDF tool currently has no upload UI for HTML files; the user
  would paste a URL. Add a file uploader for HTML in Phase 6.
- Anonymous rate limit is per-(IP or sessionId). When behind a single
  egress IP (school/office), this gets shared. Consider tying rate limit to
  sessionId only, with a slower IP-level fallback.
