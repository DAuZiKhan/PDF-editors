/**
 * HTML → PDF via headless Chromium. Implementation is intentionally lazy:
 * playwright is loaded only when this tool runs, so the rest of the platform
 * doesn't pay the install/runtime cost.
 *
 * TODO(stub): the production deployment must include a Chromium binary in the
 * worker image. Tracked in /docs/STUBS.md.
 */
export interface HtmlToPdfInput {
  /** Either a remote URL or raw HTML. URL is used if both are provided. */
  url?: string;
  html?: string;
}

export async function htmlToPdf(input: HtmlToPdfInput): Promise<Buffer> {
  if (!input.url && !input.html) throw new Error('html-to-pdf: url or html required');

  // Dynamic import so the type-check doesn't require Playwright in dev.
  // The worker image ships Chromium + the playwright package.
  let chromium: { launch: (opts: { headless: boolean }) => Promise<{ newContext: () => Promise<{ newPage: () => Promise<{ goto: (url: string, opts: { waitUntil: string; timeout: number }) => Promise<unknown>; setContent: (html: string, opts: { waitUntil: string; timeout: number }) => Promise<unknown>; pdf: (opts: unknown) => Promise<Uint8Array> }> }>; close: () => Promise<void> }> };
  try {
    const mod = (await import('playwright' as string)) as { chromium: typeof chromium };
    chromium = mod.chromium;
  } catch {
    throw new Error('html-to-pdf requires the `playwright` package and Chromium to be installed.');
  }

  const browser = await chromium.launch({ headless: true });
  try {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    if (input.url) {
      await page.goto(input.url, { waitUntil: 'networkidle', timeout: 60_000 });
    } else {
      await page.setContent(input.html!, { waitUntil: 'networkidle', timeout: 60_000 });
    }
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
