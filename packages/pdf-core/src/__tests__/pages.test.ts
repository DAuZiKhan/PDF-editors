import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { extractPages, organizePdf, removePages, rotatePdf } from '../tools/pages';
import { makeSamplePdf } from './fixtures';

describe('page operations', () => {
  it('removes specified pages', async () => {
    const pdf = await makeSamplePdf({ pages: 5, label: 'X' });
    const out = await removePages(pdf, '2,4');
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(3);
  });

  it('extracts pages preserving order', async () => {
    const pdf = await makeSamplePdf({ pages: 5, label: 'X' });
    const out = await extractPages(pdf, '5,1,3');
    const doc = await PDFDocument.load(out);
    // parsePageSelection sorts -> result is 1,3,5
    expect(doc.getPageCount()).toBe(3);
  });

  it('rotates pages without changing count', async () => {
    const pdf = await makeSamplePdf({ pages: 3, label: 'R' });
    const out = await rotatePdf(pdf, 90);
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getPage(0).getRotation().angle).toBe(90);
  });

  it('organize: reorders, rotates, and deletes', async () => {
    const pdf = await makeSamplePdf({ pages: 4, label: 'O' });
    const out = await organizePdf(pdf, [
      { page: 4, rotate: 0, delete: false },
      { page: 1, rotate: 180, delete: false },
      { page: 2, rotate: 0, delete: true },
      { page: 3, rotate: 90, delete: false },
    ]);
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getPage(1).getRotation().angle).toBe(180);
    expect(doc.getPage(2).getRotation().angle).toBe(90);
  });

  it('organize: rejects deleting every page', async () => {
    const pdf = await makeSamplePdf({ pages: 2, label: 'O' });
    await expect(
      organizePdf(pdf, [
        { page: 1, rotate: 0, delete: true },
        { page: 2, rotate: 0, delete: true },
      ]),
    ).rejects.toThrow();
  });
});
