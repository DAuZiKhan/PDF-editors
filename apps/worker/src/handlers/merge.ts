import { mergePdfs } from '@pdforge/pdf-core';
import { fetchAndValidate, publishOutput } from './io';
import type { Handler } from './types';

export const mergeHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(5);
  const buffers: Buffer[] = [];
  for (let i = 0; i < descriptor.inputs.length; i++) {
    buffers.push(await fetchAndValidate(descriptor.inputs[i]!, tool.acceptedMime));
    await reportProgress(5 + Math.round((i / descriptor.inputs.length) * 50));
  }
  await reportProgress(60);
  const merged = await mergePdfs({ pdfs: buffers });
  await reportProgress(90);
  const out = await publishOutput({
    jobId: descriptor.id,
    buffer: merged,
    filename: 'merged.pdf',
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return { ...out, meta: { sourceCount: buffers.length } };
};
