import { extractPages, organizePdf, removePages, rotatePdf } from '@pdforge/pdf-core';
import { optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const removePagesHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['remove-pages'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(50);
  const out = await removePages(buf, opts.pages);
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'pages-removed', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};

export const extractPagesHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['extract-pages'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(50);
  const out = await extractPages(buf, opts.pages);
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'extracted', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};

export const rotateHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['rotate-pdf'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(50);
  const out = await rotatePdf(buf, opts.angle, opts.pages);
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'rotated', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};

export const organizeHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['organize-pdf'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(50);
  const out = await organizePdf(buf, opts.operations);
  await reportProgress(90);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'organized', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
