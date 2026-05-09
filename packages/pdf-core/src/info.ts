import { PDFDocument } from 'pdf-lib';

export interface PdfInfo {
  pageCount: number;
  encrypted: boolean;
  /** Page dimensions in points, parallel to pageCount. */
  pages: Array<{ width: number; height: number; rotation: number }>;
  title?: string;
  author?: string;
}

export async function inspectPdf(pdf: Buffer): Promise<PdfInfo> {
  // updateMetadata: false — don't mutate timestamps just by inspecting.
  const doc = await PDFDocument.load(pdf, { updateMetadata: false, throwOnInvalidObject: false });
  const pages = doc.getPages().map((p) => ({
    width: p.getWidth(),
    height: p.getHeight(),
    rotation: p.getRotation().angle,
  }));
  return {
    pageCount: doc.getPageCount(),
    encrypted: doc.isEncrypted,
    pages,
    title: doc.getTitle() ?? undefined,
    author: doc.getAuthor() ?? undefined,
  };
}
