import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * Generic annotation primitives. The web-side editor produces a list of these
 * and the worker bakes them into the PDF. Phase 5E will extend this with form
 * fields and image annotations; for now we cover text + rectangles + lines.
 */
export type Annotation =
  | { kind: 'text'; page: number; x: number; y: number; text: string; size?: number; color?: [number, number, number] }
  | { kind: 'rect'; page: number; x: number; y: number; width: number; height: number; stroke?: [number, number, number]; fill?: [number, number, number]; opacity?: number }
  | { kind: 'line'; page: number; x1: number; y1: number; x2: number; y2: number; thickness?: number; color?: [number, number, number] };

export async function applyAnnotations(pdf: Buffer, annotations: Annotation[]): Promise<Buffer> {
  const doc = await PDFDocument.load(pdf);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const total = doc.getPageCount();

  for (const ann of annotations) {
    if (ann.page < 1 || ann.page > total) continue;
    const page = doc.getPage(ann.page - 1);
    if (ann.kind === 'text') {
      const [r, g, b] = ann.color ?? [0, 0, 0];
      page.drawText(ann.text, {
        x: ann.x,
        y: ann.y,
        size: ann.size ?? 12,
        font,
        color: rgb(r, g, b),
      });
    } else if (ann.kind === 'rect') {
      const stroke = ann.stroke;
      const fill = ann.fill;
      page.drawRectangle({
        x: ann.x,
        y: ann.y,
        width: ann.width,
        height: ann.height,
        opacity: ann.opacity ?? 1,
        borderColor: stroke ? rgb(stroke[0], stroke[1], stroke[2]) : undefined,
        color: fill ? rgb(fill[0], fill[1], fill[2]) : undefined,
        borderWidth: stroke ? 1 : 0,
      });
    } else if (ann.kind === 'line') {
      const [r, g, b] = ann.color ?? [0, 0, 0];
      page.drawLine({
        start: { x: ann.x1, y: ann.y1 },
        end: { x: ann.x2, y: ann.y2 },
        thickness: ann.thickness ?? 1,
        color: rgb(r, g, b),
      });
    }
  }
  doc.setProducer('PDForge');
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}

export interface SignaturePlacement {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** PNG buffer — typically the user's drawn or uploaded signature. */
  imagePng: Buffer;
}

/** Stamp signature images onto the PDF at the supplied placements. */
export async function applySignatures(pdf: Buffer, placements: SignaturePlacement[]): Promise<Buffer> {
  const doc = await PDFDocument.load(pdf);
  const total = doc.getPageCount();
  for (const p of placements) {
    if (p.page < 1 || p.page > total) continue;
    const png = await doc.embedPng(p.imagePng);
    const page = doc.getPage(p.page - 1);
    page.drawImage(png, { x: p.x, y: p.y, width: p.width, height: p.height });
  }
  doc.setProducer('PDForge');
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}
