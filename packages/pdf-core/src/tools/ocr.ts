import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { run, BinaryNotFoundError } from '../exec';
import { rasterizeAllPages } from '../raster';
import { mergePdfs } from './merge';

export interface OcrOptions {
  language: string; // tesseract lang code, e.g. "eng", "spa", "eng+spa"
  tesseractBin?: string;
  gsBin?: string;
}

/**
 * OCR a scanned PDF: rasterize each page, run Tesseract with `pdf` output
 * (which produces a single-page PDF with a hidden text layer), then merge.
 */
export async function ocrPdf(pdf: Buffer, opts: OcrOptions): Promise<Buffer> {
  const tess = opts.tesseractBin ?? 'tesseract';
  const pages = await rasterizeAllPages(pdf, 200, opts.gsBin);
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-ocr-'));
  try {
    const pagePdfs: Buffer[] = [];
    for (let i = 0; i < pages.length; i++) {
      const imgPath = join(dir, `page-${i}.jpg`);
      const outBase = join(dir, `page-${i}-ocr`); // tesseract appends .pdf
      await writeFile(imgPath, pages[i]!);
      try {
        await run(
          tess,
          [imgPath, outBase, '-l', opts.language, '--dpi', '200', 'pdf'],
          { timeoutMs: 120_000 },
        );
      } catch (err) {
        if (err instanceof BinaryNotFoundError) {
          throw new Error('OCR requires Tesseract, which is not installed.');
        }
        throw err;
      }
      pagePdfs.push(await readFile(`${outBase}.pdf`));
    }
    if (pagePdfs.length === 1) return pagePdfs[0]!;
    return await mergePdfs({ pdfs: pagePdfs });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
