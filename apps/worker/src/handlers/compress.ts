import { compressPdf } from '@pdforge/pdf-core';
import { env, optionsSchema } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

export const compressHandler: Handler = async ({ descriptor, tool, reportProgress }) => {
  await reportProgress(10);
  const opts = optionsSchema['compress-pdf'].parse(descriptor.options);
  const input = descriptor.inputs[0]!;
  const buf = await fetchAndValidate(input, tool.acceptedMime);
  await reportProgress(40);
  const result = await compressPdf(buf, {
    preset: opts.preset,
    ghostscriptBin: env().GHOSTSCRIPT_BIN,
  });
  await reportProgress(95);
  const published = await publishOutput({
    jobId: descriptor.id,
    buffer: result.pdf,
    filename: deriveOutputName(input.name, 'compressed', 'pdf'),
    contentType: 'application/pdf',
  });
  await reportProgress(100);
  return {
    ...published,
    meta: {
      inputBytes: result.inputBytes,
      outputBytes: result.outputBytes,
      saved: result.inputBytes - result.outputBytes,
      ratio: result.inputBytes > 0 ? result.outputBytes / result.inputBytes : 1,
      usedGhostscript: result.usedGhostscript,
    },
  };
};
