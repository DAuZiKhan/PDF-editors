import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { mergePdfs } from '../tools/merge';
import { makeSamplePdf } from './fixtures';

describe('mergePdfs', () => {
  it('combines two PDFs into one', async () => {
    const a = await makeSamplePdf({ pages: 2, label: 'A' });
    const b = await makeSamplePdf({ pages: 3, label: 'B' });
    const out = await mergePdfs({ pdfs: [a, b] });
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(5);
  });

  it('rejects fewer than two inputs', async () => {
    const a = await makeSamplePdf({ pages: 1, label: 'A' });
    await expect(mergePdfs({ pdfs: [a] })).rejects.toThrow();
  });
});
