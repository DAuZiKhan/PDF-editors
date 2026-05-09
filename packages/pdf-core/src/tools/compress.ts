import { PDFDocument } from 'pdf-lib';
import { writeFile, readFile, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { run, BinaryNotFoundError } from '../exec';

export type CompressPreset = 'low' | 'recommended' | 'extreme';

export interface CompressOptions {
  preset: CompressPreset;
  ghostscriptBin?: string;
}

export interface CompressResult {
  pdf: Buffer;
  /** True iff Ghostscript was used. False = fallback (object-stream rebuild). */
  usedGhostscript: boolean;
  inputBytes: number;
  outputBytes: number;
}

/**
 * Compress with Ghostscript when available; gracefully fall back to a
 * pdf-lib re-save with object streams + content-stream cleanup if not.
 */
export async function compressPdf(pdf: Buffer, opts: CompressOptions): Promise<CompressResult> {
  const inputBytes = pdf.length;
  const gsBin = opts.ghostscriptBin ?? 'gs';
  const dir = await mkdtemp(join(tmpdir(), 'pdforge-compress-'));
  try {
    const inputPath = join(dir, 'input.pdf');
    const outputPath = join(dir, 'output.pdf');
    await writeFile(inputPath, pdf);

    const settings = settingsFor(opts.preset);
    try {
      await run(
        gsBin,
        [
          '-q',
          '-dNOPAUSE',
          '-dBATCH',
          '-dSAFER',
          '-sDEVICE=pdfwrite',
          '-dCompatibilityLevel=1.6',
          `-dPDFSETTINGS=${settings.preset}`,
          '-dDetectDuplicateImages=true',
          '-dCompressFonts=true',
          `-dColorImageResolution=${settings.dpi}`,
          `-dGrayImageResolution=${settings.dpi}`,
          `-dMonoImageResolution=${Math.min(300, settings.dpi * 2)}`,
          '-dDownsampleColorImages=true',
          '-dDownsampleGrayImages=true',
          '-dDownsampleMonoImages=true',
          `-sOutputFile=${outputPath}`,
          inputPath,
        ],
        { timeoutMs: 180_000 },
      );
      const out = await readFile(outputPath);
      // If Ghostscript made it bigger (sometimes happens on already-optimized PDFs),
      // keep the smaller of the two.
      if (out.length < pdf.length) {
        return { pdf: out, usedGhostscript: true, inputBytes, outputBytes: out.length };
      }
      return { pdf, usedGhostscript: true, inputBytes, outputBytes: pdf.length };
    } catch (err) {
      if (!(err instanceof BinaryNotFoundError)) throw err;
      const out = await fallbackResave(pdf);
      return { pdf: out, usedGhostscript: false, inputBytes, outputBytes: out.length };
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function settingsFor(preset: CompressPreset): { preset: string; dpi: number } {
  switch (preset) {
    case 'low':
      return { preset: '/printer', dpi: 200 };
    case 'recommended':
      return { preset: '/ebook', dpi: 150 };
    case 'extreme':
      return { preset: '/screen', dpi: 96 };
  }
}

async function fallbackResave(pdf: Buffer): Promise<Buffer> {
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  doc.setProducer('PDForge');
  const bytes = await doc.save({
    useObjectStreams: true,
    addDefaultPage: false,
    objectsPerTick: 200,
  });
  return Buffer.from(bytes);
}
