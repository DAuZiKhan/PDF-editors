/**
 * Magic-byte validation. Never trust client-supplied MIME types.
 * Returns the detected MIME family or null when the bytes don't match a
 * format we accept.
 */
export type DetectedKind =
  | 'application/pdf'
  | 'image/jpeg'
  | 'image/png'
  | 'application/zip' // also covers docx/pptx/xlsx (OOXML are zip-based)
  | 'application/msword' // legacy .doc (CFBF)
  | 'text/html';

export function detectMime(buf: Uint8Array): DetectedKind | null {
  if (buf.length < 4) return null;
  // PDF: %PDF-
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return 'application/pdf';
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  )
    return 'image/png';
  // ZIP / OOXML: PK\x03\x04
  if (buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05) && (buf[3] === 0x04 || buf[3] === 0x06))
    return 'application/zip';
  // Legacy MS Office Compound File: D0 CF 11 E0 A1 B1 1A E1
  if (
    buf.length >= 8 &&
    buf[0] === 0xd0 &&
    buf[1] === 0xcf &&
    buf[2] === 0x11 &&
    buf[3] === 0xe0 &&
    buf[4] === 0xa1 &&
    buf[5] === 0xb1 &&
    buf[6] === 0x1a &&
    buf[7] === 0xe1
  )
    return 'application/msword';
  // HTML: rough — look for "<!DOCTYPE html" or "<html" within the first 256 bytes
  const head = new TextDecoder('utf-8', { fatal: false }).decode(buf.slice(0, 256)).toLowerCase();
  if (head.includes('<!doctype html') || head.includes('<html')) return 'text/html';
  return null;
}

/**
 * Cheap structural scan for PDF features that are almost always abused.
 * Does NOT replace a real AV scanner — but does catch the common drive-by cases.
 */
export interface PdfScanResult {
  ok: boolean;
  warnings: string[];
  blockers: string[];
}

const BLOCK_PATTERNS: Array<{ rx: RegExp; reason: string }> = [
  { rx: /\/JS\b|\/JavaScript\b/, reason: 'embedded JavaScript' },
  { rx: /\/Launch\b/, reason: 'launch action' },
  { rx: /\/EmbeddedFile\b/, reason: 'embedded file' },
  { rx: /\/AA\b/, reason: 'additional-action dictionary' },
  { rx: /\/OpenAction\b\s*<<\s*\/S\s*\/JavaScript/, reason: 'JS open-action' },
];

export function scanPdf(buf: Uint8Array): PdfScanResult {
  const warnings: string[] = [];
  const blockers: string[] = [];
  // Only inspect the first 5 MiB — enough to catch metadata/openaction features.
  const slice = buf.subarray(0, Math.min(buf.length, 5 * 1024 * 1024));
  const text = new TextDecoder('latin1').decode(slice);
  for (const { rx, reason } of BLOCK_PATTERNS) {
    if (rx.test(text)) blockers.push(reason);
  }
  // Header check
  if (!text.startsWith('%PDF-')) blockers.push('missing %PDF header');
  return { ok: blockers.length === 0, warnings, blockers };
}

/** Parse a 1-based page selection like "1,3-5,8" into a sorted unique list. */
export function parsePageSelection(spec: string, totalPages: number): number[] {
  const result = new Set<number>();
  const parts = spec.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) throw new Error(`invalid page spec: ${part}`);
    const start = parseInt(m[1]!, 10);
    const end = m[2] ? parseInt(m[2], 10) : start;
    if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
      throw new Error(`page out of range: ${part} (total ${totalPages})`);
    }
    const [lo, hi] = start <= end ? [start, end] : [end, start];
    for (let i = lo; i <= hi; i++) result.add(i);
  }
  return [...result].sort((a, b) => a - b);
}
