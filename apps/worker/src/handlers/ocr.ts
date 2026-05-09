import { ocrPdf } from '@pdforge/pdf-core';
import { env, optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const ocrHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['ocr-pdf'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(20);
  const out = await ocrPdf(buf, {
    language: opts.language,
    tesseractBin: env().TESSERACT_BIN,
    gsBin: env().GHOSTSCRIPT_BIN,
  });
  await reportProgress(95);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'ocr', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
