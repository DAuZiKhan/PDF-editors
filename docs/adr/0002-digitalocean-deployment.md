# ADR-0002: DigitalOcean deployment topology

- Status: **Accepted**
- Last revised: 2026-05-09 (added single-Droplet test/staging topology)

## Context

PDForge deploys to DigitalOcean. We need two distinct topologies:

1. A **single-Droplet** stack for testing, staging, and the first weeks of
   production traffic — easy to reason about, cheap, fully self-contained.
2. A **multi-component** stack for production scale — managed databases,
   App Platform for the web, dedicated worker(s), DO Spaces for storage.

Both topologies use the same Docker images and the same env-var contract,
so promoting a deployment from one to the other is a config swap, not a
rewrite.

---

## Topology A — Single Droplet (current default; test/staging)

Everything on one box, in one `docker compose` invocation.

```
                  ┌──────────────────────────────────┐
                  │        DigitalOcean Droplet       │
   Internet ──▶  │            (Ubuntu 22.04)         │
                  │  ┌──────┐                         │
                  │  │ Caddy│  ◀── 80/443, auto TLS   │
                  │  └──┬───┘                         │
                  │     │  internal network            │
                  │  ┌──▼───┐  ┌────────┐  ┌────────┐ │
                  │  │ web  │  │ worker │  │  minio │ │
                  │  └──┬───┘  └────┬───┘  └────────┘ │
                  │     │           │                 │
                  │  ┌──▼─────┐  ┌──▼──┐              │
                  │  │postgres│  │redis│              │
                  │  └────────┘  └─────┘              │
                  └──────────────────────────────────┘
```

- **Caddy** terminates TLS (Let's Encrypt) for `pdf.celixra.com` and
  `s3.pdf.celixra.com`, reverse-proxies into the docker network.
- **MinIO** is the S3-compatible storage; presigned URLs are signed
  against `https://s3.pdf.celixra.com` so the browser can PUT directly.
- **Postgres** and **Redis** run as containers with named volumes.
- **Worker** processes jobs from Redis; talks to MinIO over the internal
  docker network (no TLS, no Caddy round-trip).
- All state lives in named volumes (`postgres_data`, `redis_data`,
  `minio_data`, `caddy_data`). `docker compose down` does NOT delete data.

### When to use this topology

- Test / staging deploys.
- Solo developer demos.
- Up to ~50 concurrent jobs / day on a 4 vCPU / 8 GB Droplet.

### Operational details

- Files: `infra/docker/docker-compose.prod.yml` + `infra/Caddyfile`.
- Bootstrap: `infra/scripts/bootstrap-droplet.sh` (one-shot script for a
  fresh Ubuntu 22.04 Droplet — installs Docker, clones repo, generates
  secrets, sets up UFW + systemd unit, builds and starts everything).
- Recommended droplet: **s-4vcpu-8gb** ($48/mo). Will run on s-2vcpu-4gb
  but the worker can OOM during concurrent Office conversions.
- Cost: ~$48/mo (Droplet only).

### Limitations

- Single-host: hardware failure = full outage.
- No managed backups for Postgres — set up `pg_dump` to Spaces yourself.
- Worker contends with web, DB, Redis, MinIO for CPU and RAM. Tune
  `WORKER_CONCURRENCY` in `.env` based on observed load.
- Not horizontally scalable on its own. When you need more workers, you
  graduate to Topology B.

---

## Topology B — Production scale (eventual target)

Multi-component, partially managed.

| Concern   | Service                                    | Notes |
|-----------|--------------------------------------------|-------|
| Web       | App Platform (`web` component)             | Auto-deploys from `main`. Built from `infra/docker/web.Dockerfile`. |
| Worker    | Droplet (or DOKS later) running compose    | Heavy LibreOffice + Chromium image, persistent. |
| Database  | DO Managed Postgres                        | Daily backups, read replicas when needed. |
| Redis     | DO Managed Redis                           | TLS-enabled (`rediss://`). |
| Storage   | DO Spaces                                  | S3-compatible, lifecycle 1-day expiry. |
| DNS / TLS | App Platform terminates TLS for the web    | Caddy still fronts the worker droplet (admin only). |

### When to graduate

Trigger this migration when **any** of:

- Sustained queue backlog > 30 s.
- Web CPU > 70% sustained.
- Postgres > 4 GB working set.
- Need for blue/green deploys with zero downtime.

### Migration path (single Droplet → Topology B)

1. **Provision**: `doctl databases create pdforge-pg / pdforge-redis`.
   Create a Spaces bucket. Save credentials.
2. **Migrate data**:
   - `pg_dump` from the Droplet's postgres container, restore into managed
     PG.
   - `mc mirror local/pdforge spaces/pdforge-prod` (the bucket data is
     short-lived, so this is mostly a no-op on a quiet day).
3. **Flip envs**: rewrite `.env` to point at managed `DATABASE_URL`,
   `REDIS_URL`, and Spaces credentials.
4. **Web**: connect repo to App Platform with the spec from
   `docs/deploy/digitalocean.md`. App Platform takes over `pdf.celixra.com`.
5. **Worker stays on the Droplet**, but now its `S3_ENDPOINT` points at
   Spaces and Postgres/Redis at managed URLs. Decommission the old
   in-cluster postgres / redis / minio containers.

### Cost (rough)

- Web (App Platform `basic-xs`): $12/mo
- Worker Droplet (s-2vcpu-4gb): $24/mo
- Managed Postgres (db-s-1vcpu-1gb): $15/mo
- Managed Redis (db-s-1vcpu-1gb): $15/mo
- Spaces: $5/mo + bandwidth
- **Total: ~$70/mo + bandwidth.**

---

## Why these choices

- **Boring tech**: Docker Compose, Caddy, Postgres, Redis. No exotic infra.
- **One env-var contract**: web and worker both consume the same set of
  vars. Single Droplet sets `S3_ENDPOINT=http://minio:9000` internally
  and `https://s3.pdf.celixra.com` for browser-facing URLs; Topology B
  sets both to a Spaces URL. No code changes either way.
- **Caddy over nginx**: automatic TLS without certbot scripting.
- **Worker on a Droplet (both topologies)**: the LibreOffice + Chromium
  image is ~2 GB. App Platform's worker tier can run it but cold starts
  and image storage costs make a persistent container the better choice.

## Rejected alternatives

- **DOKS from day one**: too much ops surface for a v1 deploy. Revisit
  when Topology B itself is bottlenecked.
- **App Platform for everything (incl. worker)**: ruled out — image size
  + cold starts.
- **Self-hosted Postgres on a separate Droplet**: backup/restore burden
  not worth the small cost saving over managed.
- **Cloudflare R2 instead of Spaces**: works (S3-compatible), but adds an
  extra vendor with no clear win for a DO-native deploy. Reconsider if
  bandwidth costs become a factor.

## Operational notes (apply to both topologies)

- **Secrets**: `.env` on the Droplet is `chmod 600`, owned by root.
  In Topology B the same vars live in App Platform's encrypted env store.
- **Logging**: pino → stdout. Use `journalctl -u pdforge -f` (Topology A)
  or App Platform's runtime logs (Topology B). Forward to Better Stack /
  Papertrail in production.
- **Backups**: `pg_dump | gzip | s3cmd put` daily via cron in Topology A.
  Managed Postgres handles this in Topology B.
- **CI/CD**:
  - Topology A: SSH to Droplet, `git pull && systemctl restart pdforge`.
    Wire that as a GitHub Action.
  - Topology B: App Platform auto-deploys on push to `main`.

## Consequences

- Two compose files (`docker-compose.yml` for local dev,
  `docker-compose.prod.yml` for the Droplet). Keep them in sync where it
  matters; explicit divergence is fine.
- Caddyfile is environment-coupled (hardcoded domain). Templating would
  be over-engineering for two deploys.
- Worker image must be rebuilt whenever native deps change. Acceptable.
