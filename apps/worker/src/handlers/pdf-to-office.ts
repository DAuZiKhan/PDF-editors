import { pdfToOffice } from '@pdforge/pdf-core';
import { env } from '@pdforge/shared';
import { fetchAndValidate, publishOutput, deriveOutputName } from './io';
import type { Handler } from './types';

function makePdfToOfficeHandler(target: 'docx' | 'pptx' | 'xlsx', mime: string): Handler {
  return async ({ descriptor, tool, reportProgress }) => {
    await reportProgress(10);
    const input = descriptor.inputs[0]!;
    const buf = await fetchAndValidate(input, tool.acceptedMime);
    await reportProgress(30);
    const out = await pdfToOffice({ pdf: buf, target, libreofficeBin: env().LIBREOFFICE_BIN });
    await reportProgress(95);
    const published = await publishOutput({
      jobId: descriptor.id,
      buffer: out,
      filename: deriveOutputName(input.name, 'converted', target),
      contentType: mime,
    });
    await reportProgress(100);
    return published;
  };
}

export const pdfToWordHandler = makePdfToOfficeHandler(
  'docx',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
);
export const pdfToPowerpointHandler = makePdfToOfficeHandler(
  'pptx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
);
export const pdfToExcelHandler = makePdfToOfficeHandler(
  'xlsx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
);
