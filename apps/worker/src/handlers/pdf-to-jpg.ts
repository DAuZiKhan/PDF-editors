import { pdfToJpg } from '@pdforge/pdf-core';
import { optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const pdfToJpgHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['pdf-to-jpg'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(30);
  const result = await pdfToJpg(buf, opts);
  await reportProgress(95);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: result.zip,
    filename: deriveOutputName(input.name, 'images', 'zip'),
    contentType: 'application/zip',
  });
  await reportProgress(100);
  return { ...published, meta: { pageCount: result.pageCount } };
};
