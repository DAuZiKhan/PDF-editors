import { applyAnnotations, type Annotation } from '@pdforge/pdf-core';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const editHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = (descriptor.options ?? {}) as { annotations?: Annotation[] };
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(50);
  const out = await applyAnnotations(buf, opts.annotations ?? []);
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'edited', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
