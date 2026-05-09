import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

export interface WatermarkOptions {
  text: string;
  opacity: number;
  /** Degrees, where -45 is the classic diagonal. */
  angle: number;
  fontSize: number;
}

export async function watermarkPdf(pdf: Buffer, opts: WatermarkOptions): Promise<Buffer> {
  const doc = await PDFDocument.load(pdf);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const total = doc.getPageCount();
  for (let i = 0; i < total; i++) {
    const page = doc.getPage(i);
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(opts.text, opts.fontSize);
    const x = (width - textWidth) / 2;
    const y = height / 2 - opts.fontSize / 2;
    page.drawText(opts.text, {
      x,
      y,
      size: opts.fontSize,
      font,
      color: rgb(0.5, 0.5, 0.5),
      opacity: opts.opacity,
      rotate: degrees(opts.angle),
    });
  }
  doc.setProducer('PDForge');
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}
