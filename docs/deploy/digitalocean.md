# Deploying PDForge to DigitalOcean

This is the runbook. The architecture is documented in
`docs/adr/0002-digitalocean-deployment.md`.

## Prerequisites

- DigitalOcean account.
- `doctl` CLI installed and authenticated.
- A registered domain (App Platform will manage TLS).
- Stripe test keys (Phase 4) — not required for the first deploy.

## One-time setup

### 1. Create the Spaces bucket

```bash
# In the DO control panel, or:
s3cmd mb s3://pdforge-prod \
  --host=nyc3.digitaloceanspaces.com \
  --host-bucket="%(bucket)s.nyc3.digitaloceanspaces.com"
```

Set lifecycle: every object expires after 1 day.

```bash
aws s3api put-bucket-lifecycle-configuration \
  --bucket pdforge-prod \
  --endpoint-url https://nyc3.digitaloceanspaces.com \
  --lifecycle-configuration file://infra/spaces-lifecycle.json
```

`infra/spaces-lifecycle.json`:

```json
{
  "Rules": [
    { "ID": "expire-inputs", "Status": "Enabled", "Filter": {"Prefix": "inputs/"}, "Expiration": {"Days": 1} },
    { "ID": "expire-outputs", "Status": "Enabled", "Filter": {"Prefix": "outputs/"}, "Expiration": {"Days": 1} }
  ]
}
```

### 2. Create Managed Postgres + Redis

```bash
doctl databases create pdforge-pg --engine pg --version 16 --size db-s-1vcpu-1gb --region nyc3
doctl databases create pdforge-redis --engine redis --version 7 --size db-s-1vcpu-1gb --region nyc3
```

Capture the connection strings; they go into `DATABASE_URL` and `REDIS_URL`.

### 3. Create the Droplet for the worker

```bash
doctl compute droplet create pdforge-worker \
  --image docker-20-04 \
  --size s-4vcpu-8gb \
  --region nyc3 \
  --ssh-keys $YOUR_SSH_KEY_ID \
  --enable-monitoring
```

SSH in and:

```bash
mkdir -p /opt/pdforge
cd /opt/pdforge
# upload your .env and infra/worker-compose.yml (a one-service compose file)
docker compose up -d
```

### 4. Connect the App Platform spec for web

Point App Platform at the GitHub repo, with build:

```yaml
name: pdforge-web
services:
  - name: web
    dockerfile_path: infra/docker/web.Dockerfile
    source_dir: .
    github:
      repo: DAuZiKhan/PDF-editors
      branch: main
      deploy_on_push: true
    instance_count: 1
    instance_size_slug: basic-xs
    http_port: 3000
    health_check:
      http_path: /api/healthz
    envs:
      - { key: DATABASE_URL, scope: RUN_TIME, type: SECRET }
      - { key: REDIS_URL, scope: RUN_TIME, type: SECRET }
      - { key: S3_ENDPOINT, value: https://nyc3.digitaloceanspaces.com }
      - { key: S3_REGION, value: nyc3 }
      - { key: S3_BUCKET, value: pdforge-prod }
      - { key: S3_ACCESS_KEY, scope: RUN_TIME, type: SECRET }
      - { key: S3_SECRET_KEY, scope: RUN_TIME, type: SECRET }
      - { key: S3_FORCE_PATH_STYLE, value: "false" }
      - { key: AUTH_SECRET, scope: RUN_TIME, type: SECRET }
      - { key: NEXT_PUBLIC_APP_URL, value: https://pdforge.com }
```

## Smoke test

After deploy:

```bash
curl https://pdforge.com/api/healthz
# {"status":"ok",...}
```

Then run through merge → split → compress in a browser and verify the
output downloads.

## On-call basics

- **Web 5xx spike**: check `/api/healthz` on the App Platform component, then
  Postgres + Redis status.
- **Jobs piling up**: SSH the worker Droplet, `docker compose logs -f`. The
  most common cause is LibreOffice hanging — restart with
  `docker compose restart worker`.
- **Disk filling on the Droplet**: `/tmp/pdforge` should be cleared after
  every job; if it's not, a job died mid-run. Manually clean and check
  worker logs.
