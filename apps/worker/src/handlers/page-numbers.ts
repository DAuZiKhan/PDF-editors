import { addPageNumbers } from '@pdforge/pdf-core';
import { optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const pageNumbersHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['page-numbers'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(50);
  const out = await addPageNumbers(buf, opts);
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'numbered', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
