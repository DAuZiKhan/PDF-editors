#!/usr/bin/env bash
# =============================================================================
# PDForge — Droplet bootstrap.
# =============================================================================
# Run this once on a fresh Ubuntu 22.04 LTS Droplet.
#
#   ssh root@<droplet-ip>
#   curl -fsSL https://raw.githubusercontent.com/DAuZiKhan/PDF-editors/main/infra/scripts/bootstrap-droplet.sh -o bootstrap.sh
#   bash bootstrap.sh
#
# Recommended droplet: s-4vcpu-8gb (Ubuntu 22.04). The worker image bundles
# LibreOffice + Tesseract + Chromium and will OOM on smaller plans during
# concurrent Office conversions.
#
# What this does:
#   1. Installs Docker Engine + Compose plugin
#   2. Clones the repo to /opt/pdforge
#   3. Generates secrets and writes .env
#   4. Creates a systemd unit so the stack starts on boot
#   5. Configures UFW (allow SSH, HTTP, HTTPS)
#   6. Builds and starts the stack
#
# Idempotent: safe to re-run. Will not overwrite an existing .env.
# =============================================================================
set -euo pipefail

# -----------------------------------------------------------------------------
# Configurable knobs
# -----------------------------------------------------------------------------
REPO_URL="${REPO_URL:-https://github.com/DAuZiKhan/PDF-editors.git}"
REPO_BRANCH="${REPO_BRANCH:-main}"
INSTALL_DIR="${INSTALL_DIR:-/opt/pdforge}"
COMPOSE_FILE="infra/docker/docker-compose.prod.yml"

# -----------------------------------------------------------------------------
# Logging helpers
# -----------------------------------------------------------------------------
log()  { printf '\033[1;34m[bootstrap]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[bootstrap]\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31m[bootstrap]\033[0m %s\n' "$*" >&2; exit 1; }

[[ "${EUID:-$(id -u)}" -eq 0 ]] || die "Run as root (sudo bash $0)."

# -----------------------------------------------------------------------------
# 1. System packages
# -----------------------------------------------------------------------------
log "Updating apt and installing prerequisites"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -yqq --no-install-recommends \
  ca-certificates curl git gnupg ufw openssl jq

# -----------------------------------------------------------------------------
# 2. Docker (engine + compose plugin)
# -----------------------------------------------------------------------------
if ! command -v docker >/dev/null 2>&1; then
  log "Installing Docker Engine"
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | \
    gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg
  ARCH="$(dpkg --print-architecture)"
  CODENAME="$(. /etc/os-release && echo "${VERSION_CODENAME}")"
  echo "deb [arch=${ARCH} signed-by=/etc/apt/keyrings/docker.gpg] \
        https://download.docker.com/linux/ubuntu ${CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -qq
  apt-get install -yqq docker-ce docker-ce-cli containerd.io \
    docker-buildx-plugin docker-compose-plugin
  systemctl enable --now docker
else
  log "Docker already installed — skipping"
fi

# -----------------------------------------------------------------------------
# 3. Clone or update the repo
# -----------------------------------------------------------------------------
if [[ -d "${INSTALL_DIR}/.git" ]]; then
  log "Repo already present at ${INSTALL_DIR} — fetching latest"
  git -C "${INSTALL_DIR}" fetch origin
  git -C "${INSTALL_DIR}" checkout "${REPO_BRANCH}"
  git -C "${INSTALL_DIR}" pull --ff-only origin "${REPO_BRANCH}"
else
  log "Cloning ${REPO_URL} (branch ${REPO_BRANCH}) into ${INSTALL_DIR}"
  mkdir -p "$(dirname "${INSTALL_DIR}")"
  git clone --branch "${REPO_BRANCH}" "${REPO_URL}" "${INSTALL_DIR}"
fi

# -----------------------------------------------------------------------------
# 4. Generate / preserve .env
# -----------------------------------------------------------------------------
ENV_FILE="${INSTALL_DIR}/.env"
TEMPLATE="${INSTALL_DIR}/.env.production.example"

if [[ -f "${ENV_FILE}" ]]; then
  log ".env exists — leaving secrets untouched"
else
  [[ -f "${TEMPLATE}" ]] || die "Missing template at ${TEMPLATE}"

  log "Generating secrets and writing ${ENV_FILE}"
  AUTH_SECRET="$(openssl rand -base64 32)"
  POSTGRES_PASSWORD="$(openssl rand -base64 24 | tr -d '/+=')"
  S3_ACCESS_KEY="pdforge"
  S3_SECRET_KEY="$(openssl rand -base64 32 | tr -d '/+=')"

  install -m 0600 /dev/null "${ENV_FILE}"
  while IFS= read -r line; do
    case "${line}" in
      AUTH_SECRET=*)        line="AUTH_SECRET=${AUTH_SECRET}" ;;
      POSTGRES_PASSWORD=*)  line="POSTGRES_PASSWORD=${POSTGRES_PASSWORD}" ;;
      S3_ACCESS_KEY=*)      line="S3_ACCESS_KEY=${S3_ACCESS_KEY}" ;;
      S3_SECRET_KEY=*)      line="S3_SECRET_KEY=${S3_SECRET_KEY}" ;;
    esac
    printf '%s\n' "${line}" >> "${ENV_FILE}"
  done < "${TEMPLATE}"
  chmod 600 "${ENV_FILE}"
fi

# -----------------------------------------------------------------------------
# 5. UFW firewall
# -----------------------------------------------------------------------------
log "Configuring UFW (22/tcp, 80/tcp, 443/tcp, 443/udp)"
ufw --force reset >/dev/null
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp     comment 'SSH'
ufw allow 80/tcp     comment 'HTTP (Caddy ACME + redirect)'
ufw allow 443/tcp    comment 'HTTPS'
ufw allow 443/udp    comment 'HTTP/3'
ufw --force enable

# -----------------------------------------------------------------------------
# 6. systemd unit
# -----------------------------------------------------------------------------
UNIT=/etc/systemd/system/pdforge.service
log "Writing ${UNIT}"
# `--env-file` is required because compose's variable-interpolation lookup
# is in the directory of the compose file, not the project directory.
cat > "${UNIT}" <<UNITEOF
[Unit]
Description=PDForge stack (web + worker + caddy + postgres + redis + minio)
Requires=docker.service
After=docker.service network-online.target
Wants=network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=${INSTALL_DIR}
ExecStartPre=-/usr/bin/docker compose --env-file ${INSTALL_DIR}/.env -f ${COMPOSE_FILE} pull --ignore-pull-failures
ExecStart=/usr/bin/docker compose --env-file ${INSTALL_DIR}/.env -f ${COMPOSE_FILE} up -d --build --remove-orphans
ExecStop=/usr/bin/docker compose --env-file ${INSTALL_DIR}/.env -f ${COMPOSE_FILE} down
TimeoutStartSec=900

[Install]
WantedBy=multi-user.target
UNITEOF

systemctl daemon-reload
systemctl enable pdforge.service

# -----------------------------------------------------------------------------
# 7. Build & start
# -----------------------------------------------------------------------------
log "Building images (first run can take 10–15 min — LibreOffice is ~1.5 GB)"
cd "${INSTALL_DIR}"
systemctl start pdforge.service

# -----------------------------------------------------------------------------
# Done
# -----------------------------------------------------------------------------
PUBLIC_IP="$(curl -fsS4 https://ifconfig.me 2>/dev/null || echo 'your-droplet-ip')"
cat <<DONE

============================================================================
  PDForge bootstrap complete.
============================================================================

  Domain:          https://pdf.celixra.com
  Storage:         https://s3.pdf.celixra.com
  Droplet IP:      ${PUBLIC_IP}

  Before TLS will work, point both A records at this IP:
    pdf.celixra.com    A   ${PUBLIC_IP}
    s3.pdf.celixra.com A   ${PUBLIC_IP}

  Service control:
    systemctl status  pdforge
    systemctl restart pdforge
    journalctl -u pdforge -f

  Logs:
    cd ${INSTALL_DIR}
    docker compose --env-file .env -f ${COMPOSE_FILE} logs -f          # all services
    docker compose --env-file .env -f ${COMPOSE_FILE} logs -f web      # just web
    docker compose --env-file .env -f ${COMPOSE_FILE} logs -f worker   # just worker

  Update (after a git push):
    cd ${INSTALL_DIR}
    git pull
    systemctl restart pdforge

  Secrets are in ${ENV_FILE} (chmod 600). Back this file up.

============================================================================
DONE
