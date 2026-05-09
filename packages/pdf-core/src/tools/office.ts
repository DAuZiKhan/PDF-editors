import { mkdtemp, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { run, BinaryNotFoundError } from '../exec';

/**
 * Convert an Office document to PDF via headless LibreOffice.
 * The same call site handles Word, PowerPoint, Excel, and ODF inputs;
 * `inputName` controls the file extension LibreOffice uses to pick a filter.
 */
export async function officeToPdf(args: {
  data: Buffer;
  inputName: string;
  libreofficeBin?: string;
}): Promise<Buffer> {
  const bin = args.libreofficeBin ?? 'libreoffice';
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-office-'));
  try {
    const inPath = join(dir, sanitize(args.inputName));
    await writeFile(inPath, args.data);
    try {
      await run(
        bin,
        [
          '--headless',
          '--norestore',
          '--nologo',
          '--nofirststartwizard',
          '--convert-to',
          'pdf',
          '--outdir',
          dir,
          inPath,
        ],
        { timeoutMs: 300_000 },
      );
    } catch (err) {
      if (err instanceof BinaryNotFoundError) {
        throw new Error('Office conversions require LibreOffice, which is not installed.');
      }
      throw err;
    }
    const out = (await readdir(dir)).find((f) => f.endsWith('.pdf'));
    if (!out) throw new Error('LibreOffice did not produce a PDF');
    return await readFile(join(dir, out));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/**
 * Convert a PDF back to an Office format via LibreOffice.
 * `target` accepts LibreOffice's filter names: docx, pptx, xlsx, etc.
 * Quality varies; this is genuinely hard for non-trivial PDFs.
 */
export async function pdfToOffice(args: {
  pdf: Buffer;
  target: 'docx' | 'pptx' | 'xlsx' | 'odt';
  libreofficeBin?: string;
}): Promise<Buffer> {
  const bin = args.libreofficeBin ?? 'libreoffice';
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-pdf2office-'));
  try {
    const inPath = join(dir, 'in.pdf');
    await writeFile(inPath, args.pdf);
    const filter = filterFor(args.target);
    try {
      await run(
        bin,
        [
          '--headless',
          '--norestore',
          '--nologo',
          '--infilter=writer_pdf_import',
          '--convert-to',
          filter,
          '--outdir',
          dir,
          inPath,
        ],
        { timeoutMs: 300_000 },
      );
    } catch (err) {
      if (err instanceof BinaryNotFoundError) {
        throw new Error('PDF-to-Office conversion requires LibreOffice.');
      }
      throw err;
    }
    const out = (await readdir(dir)).find((f) => f.endsWith(`.${args.target}`));
    if (!out) throw new Error(`LibreOffice did not produce a .${args.target} file`);
    return await readFile(join(dir, out));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function filterFor(target: 'docx' | 'pptx' | 'xlsx' | 'odt'): string {
  switch (target) {
    case 'docx':
      return 'docx:MS Word 2007 XML';
    case 'pptx':
      return 'pptx:Impress MS PowerPoint 2007 XML';
    case 'xlsx':
      return 'xlsx:Calc MS Excel 2007 XML';
    case 'odt':
      return 'odt';
  }
}

function sanitize(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 200);
}
