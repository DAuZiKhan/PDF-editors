import { htmlToPdf } from '@pdforge/pdf-core';
import { downloadToBuffer, optionsSchema } from '@pdforge/shared';
import { publishOutput } from './io';
import type { Handler } from './types';

export const htmlToPdfHandler: Handler = async ({ descriptor, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['html-to-pdf'].parse(descriptor.options);
  let html: string | undefined;
  if (!opts.url) {
    const input = descriptor.inputs[0]!;
    const buf = await downloadToBuffer(input.key);
    html = buf.toString('utf-8');
  }
  await reportProgress(30);
  const pdf = await htmlToPdf({ url: opts.url, html });
  await reportProgress(95);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: pdf,
    filename: 'page.pdf',
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
