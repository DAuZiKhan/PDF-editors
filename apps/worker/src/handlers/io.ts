import {
  buildOutputKey,
  downloadToBuffer,
  uploadBuffer,
  type JobInputFile,
} from '@pdforge/shared';
import { detectMime, scanPdf } from '@pdforge/pdf-core';

/** Download an input, validate magic bytes, and (for PDFs) scan structure. */
export async function fetchAndValidate(input: JobInputFile, expectedMimes: readonly string[]): Promise<Buffer> {
  const buf = await downloadToBuffer(input.key);
  const detected = detectMime(buf);
  // OOXML and legacy Office both come back as zip/cfbf — accept those when the
  // tool's accepted MIME list includes any office type.
  const officeAccepted = expectedMimes.some((m) => m.includes('officedocument') || m.includes('msword') || m.includes('ms-excel') || m.includes('ms-powerpoint') || m.includes('opendocument'));
  const ok =
    (detected === 'application/pdf' && expectedMimes.includes('application/pdf')) ||
    (detected === 'image/jpeg' && expectedMimes.includes('image/jpeg')) ||
    (detected === 'image/png' && expectedMimes.includes('image/png')) ||
    (detected === 'application/zip' && officeAccepted) ||
    (detected === 'application/msword' && officeAccepted) ||
    (detected === 'text/html' && expectedMimes.includes('text/html'));
  if (!ok) {
    throw new Error(`file ${input.name} failed magic-byte check (detected: ${detected ?? 'unknown'})`);
  }
  if (detected === 'application/pdf') {
    const scan = scanPdf(buf);
    if (!scan.ok) {
      throw new Error(`PDF rejected: ${scan.blockers.join(', ')}`);
    }
  }
  return buf;
}

export async function publishOutput(args: {
  jobId: string;
  buffer: Buffer;
  filename: string;
  contentType: string;
}): Promise<{ outputKey: string; outputName: string; outputMime: string; outputSize: number }> {
  const key = buildOutputKey(args.jobId, args.filename);
  await uploadBuffer({
    key,
    body: args.buffer,
    contentType: args.contentType,
    metadata: { 'job-id': args.jobId },
  });
  return {
    outputKey: key,
    outputName: args.filename,
    outputMime: args.contentType,
    outputSize: args.buffer.length,
  };
}

export function deriveOutputName(originalName: string, suffix: string, ext: string): string {
  const base = originalName.replace(/\.[^.]+$/, '');
  return `${base}-${suffix}.${ext}`;
}
