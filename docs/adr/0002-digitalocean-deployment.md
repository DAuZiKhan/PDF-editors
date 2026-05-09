# ADR-0002: DigitalOcean deployment topology

- Status: **Accepted**
- Date: 2026-05-09

## Context

PDForge will deploy to DigitalOcean. DO offers App Platform (managed PaaS),
Droplets (raw VMs), DOKS (managed K8s), Spaces (S3-compatible object
storage), and Managed Databases (Postgres, Redis). We need a topology that
balances simplicity (it's the project's first prod deploy) with the need
to run a heavy worker image.

## Decision

**Two-component stack on a single Droplet for v1, with managed services
for state.** Concretely:

| Concern | Service | Notes |
|---|---|---|
| Web | App Platform — `web` component | Auto-deploys from `main`. Built from `infra/docker/web.Dockerfile`. |
| Worker | Droplet (4 vCPU / 8 GB) running docker-compose | LibreOffice + Chromium + Tesseract image is too large for App Platform's worker tier comfort zone today. |
| Database | DO Managed Postgres | Smallest tier ($15/mo) is fine until we cross 100k users. |
| Redis | DO Managed Redis | Required for BullMQ. |
| Storage | DO Spaces (S3-compatible) | Set bucket lifecycle: 1-day expiry on `inputs/` and `outputs/`. |
| DNS / TLS | DO domain or external (Cloudflare). App Platform terminates TLS for us. |

### Why a Droplet for the worker?

- The combined LibreOffice + Chromium + Tesseract image is ~2 GB. App
  Platform's worker tier can run it, but cold starts are slow and image
  storage costs dominate at our request volume.
- Workers need ample CPU + RAM headroom for OCR/Office conversions. A
  reserved Droplet is cheaper and more predictable than App Platform's
  worker tier at the size we want.
- Failure mode is graceful: the queue absorbs work while the Droplet is
  redeploying.

### Why App Platform for web?

- Stateless, low-resource, traffic-routable. App Platform is the best fit:
  no infra to babysit, automatic TLS, simple GitHub integration, blue/green
  deploys for free.

### Why Spaces?

- S3-compatible — zero code changes between MinIO (local) and Spaces
  (prod). Just point `S3_ENDPOINT` and `S3_REGION` at the right region
  (`nyc3`, `sfo3`, `ams3`, etc.) and flip `S3_FORCE_PATH_STYLE=false`.

## Topology diagram

```
                ┌───────────────┐
   Internet ──▶│  App Platform │  (web, autoscale 1-3)
                │   (Next.js)   │
                └─────┬─────────┘
                      │ HTTPS
   ┌──────────────────┼─────────────────────┐
   ▼                  ▼                     ▼
┌────────┐    ┌────────────────┐    ┌──────────────┐
│ Spaces │    │ Managed Redis  │    │ Managed PG   │
└────────┘    └───────┬────────┘    └──────────────┘
   ▲                  │
   │            BullMQ│
   │                  │
   └──────────┐  ┌────▼────────────┐
              │  │ Droplet (4/8)   │
              └──│ docker-compose  │
                 │ worker container│
                 └─────────────────┘
```

## Migration path (when we outgrow this)

1. **Worker autoscaling**: switch to DOKS, run the worker as a Deployment
   with HPA tied to BullMQ queue depth.
2. **Web autoscaling**: increase App Platform component scaling (already
   built-in).
3. **Storage CDN**: enable the Spaces CDN edge for output downloads.
4. **Read replicas**: managed Postgres supports read replicas — add when
   reporting/billing dashboards arrive.

## Operational details

- **Secrets**: stored in App Platform component env (encrypted at rest),
  mirrored to the worker Droplet via `/etc/pdforge.env` (root-only).
- **Logging**: pino → stdout → DO log forwarding to a sink (Papertrail or
  Better Stack). Container logs only — no app-level log shipping in v1.
- **Backups**: managed Postgres includes daily backups. Redis is
  ephemeral by design (queue state); don't back up.
- **CI/CD**: GitHub Actions → docker build → push to DOCR → App Platform
  deploy hook for web + ssh-based `docker compose pull && up -d` for the
  worker Droplet. (See `docs/deploy/digitalocean.md` for the runbook.)

## Consequences

- One Droplet to babysit. Acceptable at this stage; replace with DOKS when
  worker count > 1.
- Spaces lifecycle rules must be set up by hand in the DO console (or via
  the `s3api put-bucket-lifecycle` call from CI). Tracked in `docs/STUBS.md`.
- Worker Droplet image must be rebuilt whenever native deps in
  `worker.Dockerfile` change. Acceptable.

## Rejected alternatives

- **App Platform worker for everything**: ruled out due to image size and
  cold-start economics.
- **DOKS from day one**: too much operational surface for a v1 deploy.
- **Self-hosted Postgres/Redis on a Droplet**: backup/restore burden not
  worth the small cost saving.
