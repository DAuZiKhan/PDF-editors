import { pdfToPdfA } from '@pdforge/pdf-core';
import { env, optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const pdfToPdfaHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['pdf-to-pdfa'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(40);
  const out = await pdfToPdfA(buf, opts.profile, env().GHOSTSCRIPT_BIN);
  await reportProgress(95);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, `pdfa-${opts.profile}`, 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
