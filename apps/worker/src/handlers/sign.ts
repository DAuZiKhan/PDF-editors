import { applySignatures } from '@pdforge/pdf-core';
import { downloadToBuffer } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const signHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = descriptor.options as {
    placements: Array<{ page: number; x: number; y: number; width: number; height: number; imageRef: string }>;
  };
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(40);

  // Each `imageRef` is an object key in the inputs/ prefix (PNG signature image
  // uploaded the same way as the PDF). The web layer enforces the same
  // ownership prefix during job creation.
  const placements = await Promise.all(
    (opts.placements ?? []).map(async (p) => ({
      page: p.page,
      x: p.x,
      y: p.y,
      width: p.width,
      height: p.height,
      imagePng: await downloadToBuffer(p.imageRef),
    })),
  );
  await reportProgress(70);
  const out = await applySignatures(buf, placements);
  await reportProgress(95);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: out,
    filename: deriveOutputName(input.name, 'signed', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return published;
};
