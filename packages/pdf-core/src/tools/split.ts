import { PDFDocument } from 'pdf-lib';
import archiver from 'archiver';
import { Readable } from 'node:stream';
import { parsePageSelection } from '../validate';

export interface SplitByRanges {
  mode: 'ranges';
  /** Comma-separated 1-based ranges, e.g. "1-3,5,7-9". Each range becomes its own file. */
  ranges: string;
}

export interface SplitEvery {
  mode: 'every';
  /** Split every N pages. */
  everyN: number;
}

export type SplitOptions = SplitByRanges | SplitEvery;

export interface SplitOutput {
  zip: Buffer;
  fileCount: number;
}

export async function splitPdf(pdf: Buffer, opts: SplitOptions): Promise<SplitOutput> {
  const src = await PDFDocument.load(pdf);
  const total = src.getPageCount();
  const ranges = computeRanges(opts, total);
  if (ranges.length === 0) throw new Error('split produced no ranges');

  const archive = archiver('zip', { zlib: { level: 6 } });
  const collect: Buffer[] = [];
  archive.on('data', (c) => collect.push(c));
  const done = new Promise<void>((resolve, reject) => {
    archive.on('end', () => resolve());
    archive.on('error', reject);
  });

  let i = 1;
  for (const range of ranges) {
    const out = await PDFDocument.create();
    const indices = range.map((p) => p - 1);
    const copied = await out.copyPages(src, indices);
    for (const page of copied) out.addPage(page);
    out.setProducer('PDForge');
    const bytes = await out.save({ useObjectStreams: true });
    const label = range.length === 1 ? `${range[0]}` : `${range[0]}-${range[range.length - 1]}`;
    archive.append(Readable.from(Buffer.from(bytes)), { name: `part-${i}_pages-${label}.pdf` });
    i++;
  }

  await archive.finalize();
  await done;
  return { zip: Buffer.concat(collect), fileCount: ranges.length };
}

function computeRanges(opts: SplitOptions, total: number): number[][] {
  if (opts.mode === 'ranges') {
    return opts.ranges
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean)
      .map((r) => parsePageSelection(r, total));
  }
  const n = Math.max(1, Math.floor(opts.everyN));
  const out: number[][] = [];
  for (let start = 1; start <= total; start += n) {
    const end = Math.min(start + n - 1, total);
    const range: number[] = [];
    for (let p = start; p <= end; p++) range.push(p);
    out.push(range);
  }
  return out;
}
