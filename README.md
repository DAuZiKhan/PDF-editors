# PDForge

Production-grade web platform offering 25 PDF tools — merge, split, compress,
convert, OCR, sign, protect, and more. Modeled after iLovePDF, but with a
modern stack and an opinionated, boring architecture.

> **Status:** vertical slice live (scaffold + ~14 tools wired end-to-end).
> Office conversions, OCR, HTML→PDF require their respective binaries; the
> production worker image ships them. See `docs/STUBS.md`.

## Quickstart

```bash
# 1. Install dependencies
pnpm install

# 2. Start postgres, redis, minio, mailhog
pnpm infra:up

# 3. Copy env
cp .env.example .env

# 4. Run web + worker
pnpm dev
```

Open http://localhost:3000. MinIO console: http://localhost:9001
(`pdforge` / `pdforge-secret`).

## Architecture

```
┌─────────────┐    presigned PUT     ┌──────────────┐
│  Browser    │  ────────────────▶   │   MinIO/S3   │
│             │                       └──────────────┘
│             │   POST /api/jobs                ▲
│             │  ─────────▶  ┌──────────┐       │ download
│             │              │  Next.js │       │ output
│             │  poll /api/jobs/:id     │       │
└─────────────┘              └────┬─────┘       │
                                  │             │
                                  ▼             │
                            ┌──────────┐  ┌──────────┐
                            │  Redis   │◀─│  Worker  │
                            │ (BullMQ) │  │ (Node)   │
                            └──────────┘  └──────────┘
                                              │
                                              ▼
                                         pdf-lib / gs / qpdf
                                         tesseract / libreoffice
```

- **`apps/web`** — Next.js 15 (App Router). Hosts the homepage, tool pages,
  and API routes (upload-url, jobs, healthz). Server components only;
  client islands for the upload zone and tool runner.
- **`apps/worker`** — Node + BullMQ. Pulls jobs from Redis, downloads inputs
  from S3, processes via `pdf-core`, uploads outputs.
- **`packages/pdf-core`** — Framework-free PDF logic. Each tool is a pure
  function; binaries (gs/qpdf/tesseract/libreoffice) are wrapped behind
  `exec.ts` with strict argument allow-listing.
- **`packages/shared`** — Tool registry, zod schemas, S3 helpers, env
  parsing, logger.
- **`packages/ui`** — shadcn-style design system primitives + a Tailwind
  preset shared by the web app.

See `docs/adr/` for the why behind each major decision, including
`0002-digitalocean-deployment.md` for the production topology.

## Tools

| Slug | Tool | Library | Status |
|---|---|---|---|
| `merge-pdf` | Merge PDF | pdf-lib | live |
| `split-pdf` | Split PDF | pdf-lib | live |
| `remove-pages` | Remove pages | pdf-lib | live |
| `extract-pages` | Extract pages | pdf-lib | live |
| `organize-pdf` | Organize PDF | pdf-lib | live |
| `rotate-pdf` | Rotate PDF | pdf-lib | live |
| `compress-pdf` | Compress PDF | Ghostscript | live |
| `repair-pdf` | Repair PDF | qpdf + pdf-lib | live |
| `ocr-pdf` | OCR PDF | Tesseract | beta |
| `jpg-to-pdf` | JPG to PDF | sharp + pdf-lib | live |
| `word-to-pdf` | Word → PDF | LibreOffice | beta |
| `powerpoint-to-pdf` | PowerPoint → PDF | LibreOffice | beta |
| `excel-to-pdf` | Excel → PDF | LibreOffice | beta |
| `html-to-pdf` | HTML → PDF | Playwright | beta |
| `pdf-to-jpg` | PDF → JPG | Ghostscript | live |
| `pdf-to-word` | PDF → Word | LibreOffice | beta |
| `pdf-to-powerpoint` | PDF → PowerPoint | LibreOffice | beta |
| `pdf-to-excel` | PDF → Excel | LibreOffice | beta |
| `pdf-to-pdfa` | PDF → PDF/A | Ghostscript | beta |
| `page-numbers` | Add page numbers | pdf-lib | live |
| `watermark-pdf` | Watermark | pdf-lib | live |
| `edit-pdf` | Edit (annotations) | pdf-lib | beta |
| `sign-pdf` | Sign | pdf-lib | beta |
| `protect-pdf` | Protect (password) | qpdf | live |
| `unlock-pdf` | Unlock | qpdf | live |

Each tool has its own page at `/tools/<slug>` and its own doc at
`docs/tools/<slug>.md` (or under one of the grouped docs).

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Run web + worker in parallel via Turbo |
| `pnpm build` | Production builds |
| `pnpm typecheck` | TS check across the monorepo |
| `pnpm lint` | Lint |
| `pnpm test` | Vitest, every package |
| `pnpm infra:up` | Bring up postgres, redis, minio, mailhog |
| `pnpm infra:down` | Tear down infra |

## Security model

- **Magic-byte validation**: every uploaded file is re-checked server-side.
- **Malicious-PDF heuristics**: structures like `/JS`, `/Launch`,
  `/EmbeddedFile`, and JS open-actions are rejected before processing.
- **Signed URLs only**: clients never touch raw bucket credentials.
- **2-hour TTL**: bucket lifecycle expires inputs/outputs automatically; a
  Redis-driven sweeper backs that up.
- **Rate limits**: per-IP for anonymous, per-user once auth is wired.
- **CSP + standard hardening headers** on every response (see
  `apps/web/next.config.mjs`).

## Deployment

This project is designed for DigitalOcean (App Platform or Droplets +
Spaces). See `docs/adr/0002-digitalocean-deployment.md` for the full
topology and `docs/deploy/digitalocean.md` for the runbook.
