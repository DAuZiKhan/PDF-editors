import { PDFDocument } from 'pdf-lib';

export interface MergeInput {
  /** PDFs in the order they should appear in the output. */
  pdfs: Buffer[];
}

export async function mergePdfs(input: MergeInput): Promise<Buffer> {
  if (input.pdfs.length < 2) throw new Error('mergePdfs requires at least 2 inputs');
  const out = await PDFDocument.create();
  for (const buf of input.pdfs) {
    const src = await PDFDocument.load(buf, { ignoreEncryption: false });
    const indices = src.getPageIndices();
    const copied = await out.copyPages(src, indices);
    for (const page of copied) out.addPage(page);
  }
  out.setProducer('PDForge');
  out.setCreator('PDForge');
  const bytes = await out.save({ useObjectStreams: true });
  return Buffer.from(bytes);
}
