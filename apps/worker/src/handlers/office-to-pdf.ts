import { officeToPdf } from '@pdforge/pdf-core';
import { env } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

function makeOfficeHandler(label: string): Handler {
  return async ({ descriptor, tool, reportProgress }) => {
    await reportProgress(10);
    const input = descriptor.inputs[0]!;
    const buf = await fetchAndValidate(input, tool.acceptedMime);
    await reportProgress(30);
    const pdf = await officeToPdf({
      data: buf,
      inputName: input.name,
      libreofficeBin: env().LIBREOFFICE_BIN,
    });
    await reportProgress(95);
    const published = await publishOutput({
      jobId: descriptor.id,
      buffer: pdf,
      filename: deriveOutputName(input.name, label, 'pdf'),
      contentType: 'application/pdf',
    });
    await reportProgress(100);
    return published;
  };
}

export const wordToPdfHandler = makeOfficeHandler('converted');
export const powerpointToPdfHandler = makeOfficeHandler('converted');
export const excelToPdfHandler = makeOfficeHandler('converted');
