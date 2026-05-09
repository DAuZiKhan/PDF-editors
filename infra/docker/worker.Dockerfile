# PDForge worker — bundles every binary the tools need.
#
# Layers in order so the image cache hits on dependency changes only.
# Image is intentionally Debian-based: LibreOffice, Tesseract, qpdf, and
# Ghostscript all package cleanly there.

FROM node:22-bookworm-slim AS deps
WORKDIR /app

# System deps for PDF / Office / OCR
RUN apt-get update && apt-get install -y --no-install-recommends \
      ghostscript \
      qpdf \
      tesseract-ocr \
      tesseract-ocr-eng \
      tesseract-ocr-spa \
      tesseract-ocr-fra \
      tesseract-ocr-deu \
      tesseract-ocr-por \
      libreoffice \
      libreoffice-writer \
      libreoffice-calc \
      libreoffice-impress \
      fonts-liberation \
      fonts-dejavu \
      poppler-utils \
      ca-certificates \
      curl \
      tini \
   && rm -rf /var/lib/apt/lists/*

RUN npm install -g pnpm@10.0.0

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* .npmrc ./
COPY tsconfig.base.json turbo.json ./
COPY packages ./packages
COPY apps/worker ./apps/worker

RUN pnpm install --frozen-lockfile=false

ENV NODE_ENV=production
ENV WORKER_TMP_DIR=/tmp/pdforge

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["pnpm", "--filter", "@pdforge/worker", "start"]
