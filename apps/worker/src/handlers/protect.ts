import { protectPdf, unlockPdf } from '@pdforge/pdf-core';
import { env, optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const protectHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['protect-pdf'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(40);
  const out = await protectPdf(buf, { ...opts, qpdfBin: env().QPDF_BIN });
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'protected', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};

export const unlockHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['unlock-pdf'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(40);
  const out = await unlockPdf(buf, { password: opts.password, qpdfBin: env().QPDF_BIN });
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'unlocked', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
