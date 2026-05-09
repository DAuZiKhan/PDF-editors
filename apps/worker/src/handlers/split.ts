import { splitPdf } from '@pdforge/pdf-core';
import { optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const splitHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(5);
  const opts = optionsSchema['split-pdf'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(40);
  const result =
    opts.mode === 'ranges'
      ? await splitPdf(buf, { mode: 'ranges', ranges: opts.ranges ?? '' })
      : await splitPdf(buf, { mode: 'every', everyN: opts.everyN ?? 1 });
  await reportProgress(90);
  const out = await publishOutput({
    jobId: descriptor.id,
    buffer: result.zip,
    filename: deriveOutputName(input.name, 'split', 'zip'),
    contentType: 'application/zip',
  });
  await reportProgress(100);
  return { ...out, meta: { fileCount: result.fileCount } };
};
