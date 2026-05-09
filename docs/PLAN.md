# PDF Tools Platform — Build Plan

> Status: **Draft, awaiting review.** This plan covers phased rollout only.
> Stack rationale lives in `/docs/adr/0001-stack.md` (written next, after PLAN approval).

## 1. Guiding principles

1. **Vertical slices, not horizontal layers.** Ship one tool fully working
   (upload → queue → worker → download → cleanup) before adding more. Every
   subsequent tool reuses the same pipeline.
2. **Boring tech.** Postgres, Redis, S3-compatible storage, a Node web tier,
   a worker process per tool family. No exotic infra.
3. **Real PDF logic only.** Stubs are tracked in `/docs/STUBS.md` and grep-able
   via `TODO(stub):`. Nothing mocked ships to main without a tracked entry.
4. **One command boots local dev.** `pnpm dev` (or `make dev`) brings up web +
   worker + redis + minio + postgres via docker-compose.
5. **Document the pattern, then replicate.** After Tool #1 (Merge), the
   per-tool template in `/docs/tools/_template.md` is the contract every later
   tool follows.

## 2. Phased rollout

Each phase ends with: passing tests, updated docs, an ADR if architecture
shifted, and a short "what shipped / what's next" summary.

### Phase 0 — Plan & ADR (this step)
- `/docs/PLAN.md` (this file)
- Wait for review. **Hard stop.**

### Phase 1 — Scaffold
Goal: empty homepage + healthy CI + one-command local dev.

- Monorepo layout: `/apps/web`, `/apps/worker`, `/packages/pdf-core`,
  `/packages/ui`, `/packages/shared`.
- `/infra/docker-compose.yml`: postgres, redis, minio, mailhog (for later auth).
- Web app: design system (shadcn/ui + Radix + Tailwind), dark mode,
  homepage shell with tool grid (cards link to `/tools/[slug]` — most return
  "coming soon" for now), responsive nav, footer.
- Auth stub: route + session plumbing exist; provider wiring deferred to Phase 4.
- Object storage client (S3 SDK, pointed at MinIO locally) with signed URL helpers.
- Job queue: BullMQ + Redis. Worker process boots and registers handlers.
- CI: lint, typecheck, unit tests, build. GitHub Actions skeleton.
- Observability baseline: pino structured logs, request IDs, `/healthz`,
  `/metrics` (prom-client).
- Security baseline: helmet, strict CSP, CSRF, per-IP rate limit middleware.

**Exit criteria:** `pnpm dev` boots the stack; homepage renders; CI green;
empty worker connects to Redis; signed-URL upload to MinIO works in a smoke test.

### Phase 2 — Tool #1: Merge PDF (the reference implementation)
Goal: end-to-end working tool that defines the pattern for all others.

Pipeline:
1. Drag-and-drop multi-file upload to `/apps/web` (client validates size/MIME).
2. Browser PUTs each file to MinIO via short-lived signed URL.
3. Web POSTs job descriptor → BullMQ.
4. Worker pulls job, downloads inputs, runs `pdf-lib` merge, uploads result.
5. Web polls (or SSE) job status; renders progress UI.
6. On done, web hands user a signed download URL.
7. Cleanup: TTL on bucket prefix + scheduled sweeper for orphans.

Deliverables:
- `/packages/pdf-core/merge.ts` with unit tests (golden PDFs in fixtures).
- `/apps/worker/handlers/merge.ts`.
- `/apps/web/app/tools/merge/page.tsx`.
- E2E test (Playwright): upload two fixture PDFs, get one merged PDF back.
- Magic-byte validation, malicious-PDF heuristics (no `/JS`, `/JavaScript`,
  `/Launch`, `/EmbeddedFile`, suspicious `/AA` actions — reject or warn).
- `/docs/tools/_template.md` (the per-tool spec format).
- `/docs/tools/01-merge.md` (first instance of the template).

**Exit criteria:** real merge works in a real browser; E2E green in CI;
template documented.

### Phase 3 — Tools 2–5 + abstractions
Ship: Split, Compress (low/recommended/extreme via Ghostscript), Rotate,
JPG → PDF.

Refactor as patterns emerge:
- Shared `JobRunner` interface in `/packages/pdf-core`.
- Shared upload component + progress hook in `/packages/ui`.
- Per-tool config (limits, accepted MIME, presets) in one registry.

**Exit criteria:** 5 tools live, each with unit + E2E tests, each documented
under `/docs/tools/`.

### Phase 4 — Auth, billing, gating
- NextAuth (or Lucia) with email + Google + GitHub.
- Postgres schema: users, sessions, jobs, usage counters.
- Stripe in test mode: Free vs. Pro plans, customer portal, webhook handler.
- Free-tier limits enforced at API layer (size cap, daily job count, no OCR
  on free — **flagging as a product question, see §5**).
- Anonymous use still works for the free-tier-eligible tools.

**Exit criteria:** sign in/out works, Stripe checkout completes in test mode,
gating enforced and tested.

### Phase 5 — Phase-2 tools (batches of 3–5)
Order chosen to surface infra needs early:

- **Batch A (pdf-lib only):** Remove pages, Extract pages, Organize PDF
  (drag-and-drop reorder), Add page numbers, Add watermark.
- **Batch B (Ghostscript / qpdf):** Repair PDF, Protect PDF, Unlock PDF,
  PDF/A conversion.
- **Batch C (Tesseract):** OCR PDF — introduces long-running jobs and
  per-page progress reporting.
- **Batch D (LibreOffice headless):** Word/PowerPoint/Excel → PDF and back.
  Adds a heavier worker image; consider a dedicated `worker-office` service.
- **Batch E (rendering):** PDF → JPG (pdfjs + canvas), HTML → PDF
  (Playwright/Chromium worker), Sign PDF, Edit PDF (annotations layer first;
  full text edit is the hardest tool — see §5).

**Exit criteria:** all 25 tools listed in the brief are live, tested, documented.

### Phase 6 — Polish
- i18n: `next-intl`, EN + ES strings, locale-routed pages.
- Cloud import: Google Drive + Dropbox (real OAuth flows).
- Accessibility audit (axe + manual keyboard pass).
- Perf budget: LCP < 2.5s on tool pages, JS < 200KB initial.
- Mobile QA pass.
- Staging deploy + smoke tests.
- Security pass: dependency audit, CSP review, signed URL TTLs reviewed,
  malicious-PDF corpus run through every tool.

**Exit criteria:** Definition of Done from the brief is met.

## 3. Repo layout (target)

```
/apps
  /web              Next.js App Router + TS
  /worker           Node worker (BullMQ consumer)
  /worker-office    LibreOffice/Chromium worker (separate image, Phase 5D/E)
/packages
  /pdf-core         Pure PDF logic, no I/O. Unit-tested in isolation.
  /ui               Shared React components (shadcn-based)
  /shared           Types, zod schemas, tool registry, constants
/infra
  docker-compose.yml
  /docker           Worker Dockerfiles (incl. office variant)
/docs
  PLAN.md
  STUBS.md
  /adr              Numbered ADRs
  /tools            One .md per tool
README.md
```

## 4. Risks & mitigations

| Risk | Mitigation |
|---|---|
| LibreOffice headless reliability | Isolate in dedicated worker image; per-job timeouts; restart on crash. |
| OCR cost / latency | Tesseract only; per-page concurrency; Pro-only by default (flagged). |
| "Edit PDF" scope creep | Phase 5E only; ship annotations + form fields first, defer true text editing or scope it explicitly with the user. |
| Storage cost | 2-hour TTL strictly enforced; sweeper job; signed URLs only. |
| Malicious PDFs | Magic-byte check + structural scan + worker sandboxed (no network egress except S3). |
| Stripe webhook reliability | Idempotency keys, signed webhook verification, retry-safe handlers. |

## 5. Open product questions (need answers before relevant phase)

1. **Free-tier OCR?** Default plan: Pro-only (Tesseract is CPU-heavy).
   Confirm or override.
2. **Max free-tier file size?** Default plan: 25 MB free / 200 MB Pro.
3. **"Edit PDF" depth.** True text re-flow is a multi-month project. Default
   plan: ship annotations + shapes + form-fill in Phase 5E, treat full text
   editing as out of scope unless re-prioritized.
4. **Languages beyond EN/ES?** Defaulting to EN + ES per brief; expandable.
5. **Anonymous quotas.** Default plan: 3 jobs/hour/IP, 25 MB cap, no OCR/Office
   conversions.

I will ask these via `AskUserQuestion` at the start of the phase that needs
each answer — not now.

## 6. What I will NOT do (unless asked)

- Build a custom auth system (using NextAuth/Lucia).
- Build a custom queue (using BullMQ).
- Add analytics/tracking pixels.
- Wire real Stripe payments to a live account (test mode only).
- Deploy to production. Staging only by default.

## 7. Next action

After your review of this plan, I will:

1. Write `/docs/adr/0001-stack.md` with the concrete stack choice and rationale.
2. Begin Phase 1 (scaffold).

— end of plan —
