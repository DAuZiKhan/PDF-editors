import { mkdtemp, readdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { run, BinaryNotFoundError } from './exec';

/**
 * Rasterize every page of a PDF to a JPEG buffer via Ghostscript.
 * Ghostscript is already required for compress/PDF/A, so we lean on it here
 * instead of pulling in node-canvas (heavy native deps).
 */
export async function rasterizeAllPages(pdf: Buffer, dpi: number, gsBin = 'gs'): Promise<Buffer[]> {
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-raster-'));
  try {
    const inPath = join(dir, 'in.pdf');
    await writeFile(inPath, pdf);
    const outPattern = join(dir, 'page-%04d.jpg');
    try {
      await run(
        gsBin,
        [
          '-q',
          '-dNOPAUSE',
          '-dBATCH',
          '-dSAFER',
          '-sDEVICE=jpeg',
          '-dJPEGQ=88',
          `-r${Math.max(72, Math.min(300, dpi))}`,
          `-sOutputFile=${outPattern}`,
          inPath,
        ],
        { timeoutMs: 300_000 },
      );
    } catch (err) {
      if (err instanceof BinaryNotFoundError) {
        throw new Error('PDF rasterization requires Ghostscript, which is not installed.');
      }
      throw err;
    }
    const files = (await readdir(dir))
      .filter((f) => f.startsWith('page-') && f.endsWith('.jpg'))
      .sort();
    const out: Buffer[] = [];
    for (const f of files) {
      out.push(await readFile(join(dir, f)));
    }
    return out;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
