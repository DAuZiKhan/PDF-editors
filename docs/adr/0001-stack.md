# ADR-0001: Stack choice

- Status: **Accepted**
- Date: 2026-05-09
- Project name: **PDForge**

## Context

We need a production-grade web platform offering 25 PDF tools with anonymous
free use, authed Pro tier, async job processing, S3-compatible storage, and
strict security/observability requirements. Boring, shippable, well-known
tooling is preferred.

## Decision

| Layer | Choice | Why |
|---|---|---|
| Web | **Next.js 15 (App Router) + TypeScript** | Server components for tool pages, route handlers for API, edge-friendly, batteries-included. |
| Styling / UI | **Tailwind v3 + shadcn/ui-style primitives + Radix UI** | Industry standard, dark mode trivially, copy-into-repo components avoid runtime cost. |
| Worker | **Node.js + BullMQ + Redis** | Same language as web, shared types via monorepo, BullMQ handles retries/concurrency/progress. |
| PDF core | **pdf-lib** (primary) + **pdfjs-dist** (rendering) + **Ghostscript** (compress/PDF/A) + **qpdf** (encrypt/decrypt/repair) + **Tesseract** (OCR) + **LibreOffice headless** (Office conversions) + **Sharp** (image ops) | Each tool picks the right library; pdf-lib covers the majority. |
| DB | **Postgres 16 + Drizzle ORM** | Boring, relational, Drizzle is type-safe and lightweight (no client codegen). |
| Storage | **S3-compatible (MinIO local, real S3 in prod)** | Standard. Signed URLs for upload + download. Lifecycle rules for 2h TTL. |
| Auth | **Auth.js (NextAuth v5)** | Email magic link + Google + GitHub providers, well-trodden Next.js path. |
| Billing | **Stripe (test mode)** | Standard. Webhook for subscription state. |
| i18n | **next-intl** | App Router-native, message-catalog based, EN + ES. |
| Logging | **pino** | Fast, structured, request-scoped child loggers. |
| Metrics | **prom-client** at `/metrics` | Standard Prometheus exposition. |
| Tests | **Vitest** (unit) + **Playwright** (E2E) | Vitest is fast and ESM-native; Playwright for browser-driven tool tests. |
| Monorepo | **pnpm workspaces + Turborepo** | pnpm for installs, Turborepo for caching `lint/test/build`. |
| Local dev | **docker-compose** (postgres, redis, minio, mailhog) + `pnpm dev` for app processes | One command bootstraps everything. |
| CI | **GitHub Actions** | Standard. |

## Rejected alternatives

- **Remix / SvelteKit / SolidStart**: smaller ecosystems for the kinds of
  primitives we need (auth, signed URLs, App Router caching). Next has the
  community gravity.
- **Python microservice for PDF ops**: tempting (PyMuPDF is excellent), but it
  doubles the language surface, complicates type sharing, and pdf-lib +
  shelling out to Ghostscript/qpdf/Tesseract from Node covers every tool we
  need. Revisit only if a tool genuinely requires PyMuPDF.
- **Fastify/Hono separate API tier**: Next route handlers are sufficient at
  this scale. Worker is the only separate process. Split the API tier later if
  read traffic justifies it.
- **Firebase / Supabase**: the auth+db+storage bundle isn't worth the lock-in
  here. Postgres + S3 + Auth.js are equivalent and portable.
- **Prisma**: heavier than Drizzle, requires a generate step, and we don't
  need its features.
- **Serverless workers (Lambda)**: cold starts, 15-minute hard cap, painful
  for LibreOffice/Ghostscript. A persistent worker container is simpler.

## Consequences

- One language (TypeScript) end-to-end; one `pnpm install` for the whole repo.
- Worker image will be heavy (LibreOffice + Ghostscript + qpdf + Tesseract).
  We'll split it into two images in Phase 5: `worker-light` (pdf-lib /
  Ghostscript / qpdf) and `worker-office` (LibreOffice + Chromium).
- Native binaries (gs, qpdf, tesseract, libreoffice) must be present in the
  worker image. Code in `pdf-core` calls them via `child_process` with strict
  argument allow-lists. If a binary is missing locally, the relevant tool is
  marked unavailable rather than failing silently.
- Tight coupling to Next.js — acceptable; the `pdf-core` package is framework-
  free and could be lifted out if we ever needed to.
