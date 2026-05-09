import { writeFile, readFile, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { run, BinaryNotFoundError } from '../exec';

export interface ProtectOptions {
  userPassword: string;
  ownerPassword?: string;
  qpdfBin?: string;
}

/**
 * Encrypt a PDF with AES-256 via qpdf. Throws if qpdf is missing — there is
 * no acceptable JS-only fallback (pdf-lib does not implement encryption).
 */
export async function protectPdf(pdf: Buffer, opts: ProtectOptions): Promise<Buffer> {
  const bin = opts.qpdfBin ?? 'qpdf';
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-protect-'));
  try {
    const inPath = join(dir, 'in.pdf');
    const outPath = join(dir, 'out.pdf');
    await writeFile(inPath, pdf);
    const owner = opts.ownerPassword ?? opts.userPassword;
    try {
      await run(
        bin,
        [
          '--encrypt',
          opts.userPassword,
          owner,
          '256',
          '--',
          inPath,
          outPath,
        ],
        { timeoutMs: 60_000 },
      );
    } catch (err) {
      if (err instanceof BinaryNotFoundError) {
        throw new Error('PDF protection requires qpdf, which is not installed on this worker.');
      }
      throw err;
    }
    return await readFile(outPath);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export interface UnlockOptions {
  password: string;
  qpdfBin?: string;
}

export async function unlockPdf(pdf: Buffer, opts: UnlockOptions): Promise<Buffer> {
  const bin = opts.qpdfBin ?? 'qpdf';
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-unlock-'));
  try {
    const inPath = join(dir, 'in.pdf');
    const outPath = join(dir, 'out.pdf');
    await writeFile(inPath, pdf);
    try {
      await run(
        bin,
        [`--password=${opts.password}`, '--decrypt', inPath, outPath],
        { timeoutMs: 60_000 },
      );
    } catch (err) {
      if (err instanceof BinaryNotFoundError) {
        throw new Error('PDF unlock requires qpdf, which is not installed on this worker.');
      }
      throw err;
    }
    return await readFile(outPath);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
