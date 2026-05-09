import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { jpgToPdf } from '../tools/jpg-to-pdf';

async function makeJpg(w: number, h: number): Promise<Buffer> {
  return await sharp({
    create: { width: w, height: h, channels: 3, background: { r: 200, g: 100, b: 50 } },
  })
    .jpeg()
    .toBuffer();
}

describe('jpgToPdf', () => {
  it('produces one page per image, fit mode', async () => {
    const a = await makeJpg(400, 300);
    const b = await makeJpg(600, 800);
    const out = await jpgToPdf(
      { images: [{ data: a, mime: 'image/jpeg' }, { data: b, mime: 'image/jpeg' }] },
      { pageSize: 'fit', orientation: 'portrait', margin: 0 },
    );
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(2);
  });

  it('respects A4 page size', async () => {
    const a = await makeJpg(400, 300);
    const out = await jpgToPdf(
      { images: [{ data: a, mime: 'image/jpeg' }] },
      { pageSize: 'a4', orientation: 'portrait', margin: 36 },
    );
    const doc = await PDFDocument.load(out);
    const page = doc.getPage(0);
    // A4 portrait = 595 x 842 pt
    expect(Math.round(page.getWidth())).toBe(595);
    expect(Math.round(page.getHeight())).toBe(842);
  });
});
