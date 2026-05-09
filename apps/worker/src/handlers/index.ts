import type { Handler } from './types';
import { mergeHandler } from './merge';
import { splitHandler } from './split';
import {
  removePagesHandler,
  extractPagesHandler,
  rotateHandler,
  organizeHandler,
} from './pages';
import { jpgToPdfHandler } from './jpg-to-pdf';
import { pageNumbersHandler } from './page-numbers';
import { watermarkHandler } from './watermark';
import { compressHandler } from './compress';
import { protectHandler, unlockHandler } from './protect';
import { repairHandler } from './repair';
import { pdfToJpgHandler } from './pdf-to-jpg';
import { wordToPdfHandler, powerpointToPdfHandler, excelToPdfHandler } from './office-to-pdf';
import {
  pdfToWordHandler,
  pdfToPowerpointHandler,
  pdfToExcelHandler,
} from './pdf-to-office';
import { pdfToPdfaHandler } from './pdf-to-pdfa';
import { ocrHandler } from './ocr';
import { htmlToPdfHandler } from './html-to-pdf';
import { editHandler } from './edit';
import { signHandler } from './sign';

const handlers: Record<string, Handler> = {
  'merge-pdf': mergeHandler,
  'split-pdf': splitHandler,
  'remove-pages': removePagesHandler,
  'extract-pages': extractPagesHandler,
  'rotate-pdf': rotateHandler,
  'organize-pdf': organizeHandler,
  'jpg-to-pdf': jpgToPdfHandler,
  'page-numbers': pageNumbersHandler,
  'watermark-pdf': watermarkHandler,
  'compress-pdf': compressHandler,
  'protect-pdf': protectHandler,
  'unlock-pdf': unlockHandler,
  'repair-pdf': repairHandler,
  'pdf-to-jpg': pdfToJpgHandler,
  'word-to-pdf': wordToPdfHandler,
  'powerpoint-to-pdf': powerpointToPdfHandler,
  'excel-to-pdf': excelToPdfHandler,
  'pdf-to-word': pdfToWordHandler,
  'pdf-to-powerpoint': pdfToPowerpointHandler,
  'pdf-to-excel': pdfToExcelHandler,
  'pdf-to-pdfa': pdfToPdfaHandler,
  'ocr-pdf': ocrHandler,
  'html-to-pdf': htmlToPdfHandler,
  'edit-pdf': editHandler,
  'sign-pdf': signHandler,
};

export function handlerFor(slug: string): Handler {
  const h = handlers[slug];
  if (!h) throw new Error(`no handler registered for tool ${slug}`);
  return h;
}
