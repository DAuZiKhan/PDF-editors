import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export type Position =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface PageNumbersOptions {
  position: Position;
  fontSize: number;
  startAt: number;
  /** Format string. {n} = current number, {total} = total pages. */
  format: string;
}

export async function addPageNumbers(pdf: Buffer, opts: PageNumbersOptions): Promise<Buffer> {
  const doc = await PDFDocument.load(pdf);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const total = doc.getPageCount();
  const margin = 24;
  for (let i = 0; i < total; i++) {
    const n = opts.startAt + i;
    const text = opts.format.replace('{n}', String(n)).replace('{total}', String(total));
    const page = doc.getPage(i);
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, opts.fontSize);
    const { x, y } = positionFor(opts.position, width, height, textWidth, opts.fontSize, margin);
    page.drawText(text, {
      x,
      y,
      size: opts.fontSize,
      font,
      color: rgb(0.15, 0.15, 0.15),
    });
  }
  doc.setProducer('PDForge');
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}

function positionFor(
  pos: Position,
  pw: number,
  ph: number,
  tw: number,
  th: number,
  margin: number,
): { x: number; y: number } {
  const left = margin;
  const center = (pw - tw) / 2;
  const right = pw - tw - margin;
  const top = ph - margin - th;
  const bottom = margin;
  switch (pos) {
    case 'top-left':
      return { x: left, y: top };
    case 'top-center':
      return { x: center, y: top };
    case 'top-right':
      return { x: right, y: top };
    case 'bottom-left':
      return { x: left, y: bottom };
    case 'bottom-center':
      return { x: center, y: bottom };
    case 'bottom-right':
      return { x: right, y: bottom };
  }
}
