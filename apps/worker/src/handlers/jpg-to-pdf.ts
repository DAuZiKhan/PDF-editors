import { jpgToPdf } from '@pdforge/pdf-core';
import { optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput } from './io';
import type { Handler } from './types';

export const jpgToPdfHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(5);
  const opts = optionsSchema['jpg-to-pdf'].parse(descriptor.options);
  const images: Array<{ data: Buffer; mime: 'image/jpeg' | 'image/png' }> = [];
  for (let i = 0; i < descriptor.inputs.length; i++) {
    const input = descriptor.inputs[i]!;
    const buf = await fetchAndValidate(input, tool.acceptedMime);
    images.push({ data: buf, mime: input.mime === 'image/png' ? 'image/png' : 'image/jpeg' });
    await reportProgress(5 + Math.round((i / descriptor.inputs.length) * 60));
  }
  const out = await jpgToPdf({ images }, opts);
  await reportProgress(95);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: 'images.pdf',
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return { ...published, meta: { imageCount: images.length } };
};
