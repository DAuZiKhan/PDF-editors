import { PDFDocument } from 'pdf-lib';
import { writeFile, readFile, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { run, BinaryNotFoundError } from '../exec';

/**
 * Best-effort repair. Tries qpdf's normalization first (handles most
 * cross-reference and stream corruption), then falls back to pdf-lib
 * re-parse + save which fixes simpler cases.
 */
export async function repairPdf(pdf: Buffer, qpdfBin = 'qpdf'): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-repair-'));
  try {
    const inPath = join(dir, 'in.pdf');
    const outPath = join(dir, 'out.pdf');
    await writeFile(inPath, pdf);
    try {
      await run(
        qpdfBin,
        ['--linearize', '--object-streams=generate', inPath, outPath],
        { timeoutMs: 60_000 },
      );
      return await readFile(outPath);
    } catch (err) {
      if (!(err instanceof BinaryNotFoundError)) {
        // qpdf is present but failed: try pdf-lib re-save before giving up
      }
      try {
        const doc = await PDFDocument.load(pdf, { ignoreEncryption: false, throwOnInvalidObject: false });
        doc.setProducer('PDForge');
        const out = await doc.save({ useObjectStreams: true });
        return Buffer.from(out);
      } catch (inner) {
        throw new Error(`could not repair PDF: ${(inner as Error).message}`);
      }
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
