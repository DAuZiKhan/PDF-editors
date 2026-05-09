import { PDFDocument, degrees } from 'pdf-lib';
import { parsePageSelection } from '../validate';

export async function removePages(pdf: Buffer, spec: string): Promise<Buffer> {
  const src = await PDFDocument.load(pdf);
  const total = src.getPageCount();
  const toRemove = new Set(parsePageSelection(spec, total));
  if (toRemove.size === total) throw new Error('cannot remove every page');
  const out = await PDFDocument.create();
  const keep: number[] = [];
  for (let i = 1; i <= total; i++) if (!toRemove.has(i)) keep.push(i - 1);
  const copied = await out.copyPages(src, keep);
  for (const page of copied) out.addPage(page);
  out.setProducer('PDForge');
  return Buffer.from(await out.save({ useObjectStreams: true }));
}

export async function extractPages(pdf: Buffer, spec: string): Promise<Buffer> {
  const src = await PDFDocument.load(pdf);
  const total = src.getPageCount();
  const keep = parsePageSelection(spec, total).map((p) => p - 1);
  if (keep.length === 0) throw new Error('no pages selected');
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, keep);
  for (const page of copied) out.addPage(page);
  out.setProducer('PDForge');
  return Buffer.from(await out.save({ useObjectStreams: true }));
}

export type RotateAngle = 90 | 180 | 270;

export async function rotatePdf(
  pdf: Buffer,
  angle: RotateAngle,
  pagesSpec?: string,
): Promise<Buffer> {
  const doc = await PDFDocument.load(pdf);
  const total = doc.getPageCount();
  const targets = pagesSpec
    ? new Set(parsePageSelection(pagesSpec, total))
    : new Set(Array.from({ length: total }, (_, i) => i + 1));
  for (let i = 0; i < total; i++) {
    if (!targets.has(i + 1)) continue;
    const page = doc.getPage(i);
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle) % 360));
  }
  doc.setProducer('PDForge');
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}

export interface OrganizeOp {
  page: number; // 1-based, references the *original* page index
  rotate: 0 | 90 | 180 | 270;
  delete: boolean;
}

/**
 * Rebuild the document from a sequence of ops. The sequence dictates the new
 * order; pages with `delete: true` are dropped; rotation is applied per op.
 */
export async function organizePdf(pdf: Buffer, ops: OrganizeOp[]): Promise<Buffer> {
  const src = await PDFDocument.load(pdf);
  const total = src.getPageCount();
  const kept = ops.filter((o) => !o.delete);
  if (kept.length === 0) throw new Error('all pages deleted');
  for (const op of kept) {
    if (op.page < 1 || op.page > total) throw new Error(`page out of range: ${op.page}`);
  }
  const out = await PDFDocument.create();
  const indices = kept.map((o) => o.page - 1);
  const copied = await out.copyPages(src, indices);
  copied.forEach((page, i) => {
    const op = kept[i]!;
    if (op.rotate) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + op.rotate) % 360));
    }
    out.addPage(page);
  });
  out.setProducer('PDForge');
  return Buffer.from(await out.save({ useObjectStreams: true }));
}
