import { repairPdf } from '@pdforge/pdf-core';
import { env } from '@pdforge/shared';
import { downloadToBuffer } from '@pdforge/shared';
import { publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

// Repair intentionally skips the magic-byte gate — corrupt PDFs may have
// damaged headers. We do require the file to be present in storage, though.
export const repairHandler: Handler = async ({ descriptor, reportProgress }) => {
  await reportProgress(10);
  const input = descriptor.inputs[0]!;
  const buf = await downloadToBuffer(input.key);
  await reportProgress(40);
  const out = await repairPdf(buf, env().QPDF_BIN);
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'repaired', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
