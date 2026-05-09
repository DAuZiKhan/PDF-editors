import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export async function makeSamplePdf(args: {
  pages: number;
  label: string;
}): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < args.pages; i++) {
    const page = doc.addPage([612, 792]);
    page.drawText(`${args.label} — page ${i + 1}`, {
      x: 72,
      y: 720,
      size: 24,
      font,
      color: rgb(0.1, 0.1, 0.1),
    });
  }
  return Buffer.from(await doc.save());
}
