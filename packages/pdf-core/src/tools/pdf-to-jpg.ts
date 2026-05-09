import archiver from 'archiver';
import { Readable } from 'node:stream';

export interface PdfToJpgOptions {
  /** Render DPI. 150 is a reasonable default. */
  dpi: number;
}

export interface PdfToJpgResult {
  zip: Buffer;
  pageCount: number;
}

/**
 * Render every page of a PDF as a JPG and return them in a zip.
 * Implementation note: uses pdfjs-dist (legacy build) + sharp. We avoid
 * `node-canvas` since its native deps add 100+ MB to the worker image; sharp
 * is already required for jpg-to-pdf so reuse it as the rasterizer.
 */
export async function pdfToJpg(pdf: Buffer, opts: PdfToJpgOptions): Promise<PdfToJpgResult> {
  const { rasterizeAllPages } = await import('../raster.js');
  const pages = await rasterizeAllPages(pdf, opts.dpi);

  const archive = archiver('zip', { zlib: { level: 6 } });
  const chunks: Buffer[] = [];
  archive.on('data', (c) => chunks.push(c));
  const done = new Promise<void>((resolve, reject) => {
    archive.on('end', () => resolve());
    archive.on('error', reject);
  });
  pages.forEach((jpg, i) => {
    archive.append(Readable.from(jpg), { name: `page-${String(i + 1).padStart(3, '0')}.jpg` });
  });
  await archive.finalize();
  await done;
  return { zip: Buffer.concat(chunks), pageCount: pages.length };
}
