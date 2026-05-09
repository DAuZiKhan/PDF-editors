import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { run, BinaryNotFoundError } from '../exec';

export type PdfaProfile = '1b' | '2b' | '3b';

export async function pdfToPdfA(pdf: Buffer, profile: PdfaProfile, gsBin = 'gs'): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-pdfa-'));
  try {
    const inPath = join(dir, 'in.pdf');
    const outPath = join(dir, 'out.pdf');
    await writeFile(inPath, pdf);
    const part = profile === '1b' ? '1' : profile === '2b' ? '2' : '3';
    try {
      await run(
        gsBin,
        [
          '-q',
          '-dNOPAUSE',
          '-dBATCH',
          '-dSAFER',
          '-sDEVICE=pdfwrite',
          `-dPDFA=${part}`,
          '-dPDFACompatibilityPolicy=1',
          '-sColorConversionStrategy=UseDeviceIndependentColor',
          `-sOutputFile=${outPath}`,
          inPath,
        ],
        { timeoutMs: 300_000 },
      );
    } catch (err) {
      if (err instanceof BinaryNotFoundError) {
        throw new Error('PDF/A conversion requires Ghostscript.');
      }
      throw err;
    }
    return await readFile(outPath);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
