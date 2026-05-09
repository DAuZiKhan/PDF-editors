import { PDFDocument, PageSizes } from 'pdf-lib';
import sharp from 'sharp';

export interface JpgToPdfOptions {
  pageSize: 'fit' | 'a4' | 'letter';
  orientation: 'portrait' | 'landscape';
  /** Margin in points. */
  margin: number;
}

export interface JpgToPdfInput {
  images: Array<{ data: Buffer; mime: 'image/jpeg' | 'image/png' }>;
}

export async function jpgToPdf(input: JpgToPdfInput, opts: JpgToPdfOptions): Promise<Buffer> {
  if (input.images.length === 0) throw new Error('no images supplied');
  const out = await PDFDocument.create();

  for (const img of input.images) {
    // Re-encode through sharp to drop EXIF and normalize. JPEGs that are CMYK
    // will be coerced to sRGB so pdf-lib can embed them.
    const sharpInst = sharp(img.data, { failOn: 'error' }).rotate(); // honor EXIF orientation
    const meta = await sharpInst.metadata();
    let bytes: Buffer;
    let kind: 'jpg' | 'png';
    if (img.mime === 'image/png' || meta.hasAlpha) {
      bytes = await sharpInst.png({ compressionLevel: 8 }).toBuffer();
      kind = 'png';
    } else {
      bytes = await sharpInst.jpeg({ quality: 92, mozjpeg: true }).toBuffer();
      kind = 'jpg';
    }

    const embedded =
      kind === 'jpg' ? await out.embedJpg(bytes) : await out.embedPng(bytes);

    const sizePts = pageSize(opts);
    const isLandscape = opts.orientation === 'landscape';
    const [pw, ph] = sizePts === 'fit'
      ? [embedded.width + opts.margin * 2, embedded.height + opts.margin * 2]
      : isLandscape
        ? [sizePts[1], sizePts[0]]
        : sizePts;
    const page = out.addPage([pw, ph]);

    const inner = { w: pw - opts.margin * 2, h: ph - opts.margin * 2 };
    const scale = sizePts === 'fit' ? 1 : Math.min(inner.w / embedded.width, inner.h / embedded.height);
    const w = embedded.width * scale;
    const h = embedded.height * scale;
    const x = (pw - w) / 2;
    const y = (ph - h) / 2;
    page.drawImage(embedded, { x, y, width: w, height: h });
  }

  out.setProducer('PDForge');
  return Buffer.from(await out.save({ useObjectStreams: true }));
}

function pageSize(opts: JpgToPdfOptions): readonly [number, number] | 'fit' {
  switch (opts.pageSize) {
    case 'fit':
      return 'fit';
    case 'a4':
      return PageSizes.A4;
    case 'letter':
      return PageSizes.Letter;
  }
}
