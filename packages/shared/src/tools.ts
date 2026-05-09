import { z } from 'zod';

export type ToolCategory = 'organize' | 'optimize' | 'convert-to' | 'convert-from' | 'edit' | 'security';

export type ToolStatus = 'live' | 'beta' | 'planned';

export interface ToolDefinition {
  /** URL slug, also the BullMQ job name. */
  slug: string;
  /** Human-facing title. */
  name: string;
  /** One-line tagline shown on the homepage card. */
  tagline: string;
  /** Longer description shown on the tool page. */
  description: string;
  category: ToolCategory;
  status: ToolStatus;
  /** Allow multiple input files? Most tools take 1; merge/jpg-to-pdf take many. */
  multiFile: boolean;
  /** Accepted MIME types (also enforced server-side via magic bytes). */
  acceptedMime: readonly string[];
  /** Browser `accept` attribute. */
  accept: string;
  /** Output MIME — usually application/pdf. */
  outputMime: string;
  /** Default output extension (no dot). */
  outputExt: string;
  /** Free-tier gating: is this tool available without auth? */
  freeTier: boolean;
  /** Lucide icon name; resolved on the client. */
  icon: string;
  /** Color accent (Tailwind class fragment) for the homepage card. */
  accent: string;
}

const PDF = ['application/pdf'] as const;
const PDF_AND_IMAGES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
const IMAGES = ['image/jpeg', 'image/png'] as const;
const OFFICE = [
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.oasis.opendocument.text',
  'application/vnd.oasis.opendocument.presentation',
  'application/vnd.oasis.opendocument.spreadsheet',
] as const;

export const tools: readonly ToolDefinition[] = [
  // Organize
  {
    slug: 'merge-pdf',
    name: 'Merge PDF',
    tagline: 'Combine multiple PDFs into one document.',
    description:
      'Drop in two or more PDFs, drag to reorder, and export a single combined file. Bookmarks and page sizes are preserved per source.',
    category: 'organize',
    status: 'live',
    multiFile: true,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Combine',
    accent: 'from-rose-500/20 to-rose-500/5',
  },
  {
    slug: 'split-pdf',
    name: 'Split PDF',
    tagline: 'Extract pages or split into multiple files.',
    description:
      'Choose page ranges to extract, or split a PDF every N pages. Each range becomes its own file in a downloadable zip.',
    category: 'organize',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/zip',
    outputExt: 'zip',
    freeTier: true,
    icon: 'Scissors',
    accent: 'from-sky-500/20 to-sky-500/5',
  },
  {
    slug: 'remove-pages',
    name: 'Remove pages',
    tagline: 'Delete unwanted pages from a PDF.',
    description: 'Pick the pages to remove; download a new PDF without them.',
    category: 'organize',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Eraser',
    accent: 'from-orange-500/20 to-orange-500/5',
  },
  {
    slug: 'extract-pages',
    name: 'Extract pages',
    tagline: 'Pull selected pages into a new PDF.',
    description: 'Choose pages to keep and export them as a fresh PDF.',
    category: 'organize',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'FileOutput',
    accent: 'from-amber-500/20 to-amber-500/5',
  },
  {
    slug: 'organize-pdf',
    name: 'Organize PDF',
    tagline: 'Reorder, rotate, or remove pages visually.',
    description:
      'Drag-and-drop UI to reorder pages, rotate individuals, and drop the ones you don’t need.',
    category: 'organize',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'LayoutGrid',
    accent: 'from-fuchsia-500/20 to-fuchsia-500/5',
  },
  {
    slug: 'rotate-pdf',
    name: 'Rotate PDF',
    tagline: 'Rotate all or specific pages.',
    description: 'Rotate pages by 90°, 180°, or 270°. Apply to every page or selected ones.',
    category: 'organize',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'RotateCw',
    accent: 'from-emerald-500/20 to-emerald-500/5',
  },

  // Optimize
  {
    slug: 'compress-pdf',
    name: 'Compress PDF',
    tagline: 'Shrink PDFs while keeping quality.',
    description:
      'Three presets: low (fastest), recommended (balanced), and extreme (smallest). Uses Ghostscript with optimized image settings.',
    category: 'optimize',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'ArchiveRestore',
    accent: 'from-teal-500/20 to-teal-500/5',
  },
  {
    slug: 'repair-pdf',
    name: 'Repair PDF',
    tagline: 'Fix damaged or corrupted PDFs.',
    description: 'Best-effort recovery using qpdf and pdf-lib re-parsing.',
    category: 'optimize',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Wrench',
    accent: 'from-yellow-500/20 to-yellow-500/5',
  },
  {
    slug: 'ocr-pdf',
    name: 'OCR PDF',
    tagline: 'Make scanned PDFs searchable.',
    description:
      'Run Tesseract OCR over each page and embed an invisible text layer. English by default; more languages on Pro.',
    category: 'optimize',
    status: 'beta',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: false,
    icon: 'ScanText',
    accent: 'from-indigo-500/20 to-indigo-500/5',
  },

  // Convert TO PDF
  {
    slug: 'jpg-to-pdf',
    name: 'JPG to PDF',
    tagline: 'Combine images into a PDF.',
    description: 'Drop in JPGs or PNGs, choose page size and orientation, get one PDF.',
    category: 'convert-to',
    status: 'live',
    multiFile: true,
    acceptedMime: IMAGES,
    accept: 'image/jpeg,image/png,.jpg,.jpeg,.png',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Image',
    accent: 'from-pink-500/20 to-pink-500/5',
  },
  {
    slug: 'word-to-pdf',
    name: 'Word to PDF',
    tagline: 'Convert .doc / .docx to PDF.',
    description: 'High-fidelity conversion via LibreOffice headless.',
    category: 'convert-to',
    status: 'beta',
    multiFile: false,
    acceptedMime: OFFICE,
    accept:
      '.doc,.docx,.odt,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'FileText',
    accent: 'from-blue-500/20 to-blue-500/5',
  },
  {
    slug: 'powerpoint-to-pdf',
    name: 'PowerPoint to PDF',
    tagline: 'Convert .ppt / .pptx to PDF.',
    description: 'Slide-perfect rendering via LibreOffice headless.',
    category: 'convert-to',
    status: 'beta',
    multiFile: false,
    acceptedMime: OFFICE,
    accept:
      '.ppt,.pptx,.odp,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Presentation',
    accent: 'from-red-500/20 to-red-500/5',
  },
  {
    slug: 'excel-to-pdf',
    name: 'Excel to PDF',
    tagline: 'Convert .xls / .xlsx to PDF.',
    description: 'Spreadsheet-aware conversion via LibreOffice.',
    category: 'convert-to',
    status: 'beta',
    multiFile: false,
    acceptedMime: OFFICE,
    accept:
      '.xls,.xlsx,.ods,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Table',
    accent: 'from-green-500/20 to-green-500/5',
  },
  {
    slug: 'html-to-pdf',
    name: 'HTML to PDF',
    tagline: 'Render a URL or HTML file as PDF.',
    description: 'Headless Chromium prints to a PDF with print stylesheets respected.',
    category: 'convert-to',
    status: 'beta',
    multiFile: false,
    acceptedMime: ['text/html', 'application/xhtml+xml'],
    accept: '.html,.htm,text/html',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Code',
    accent: 'from-cyan-500/20 to-cyan-500/5',
  },

  // Convert FROM PDF
  {
    slug: 'pdf-to-jpg',
    name: 'PDF to JPG',
    tagline: 'Render each page as an image.',
    description: 'Each PDF page becomes a JPG; pages bundled in a downloadable zip.',
    category: 'convert-from',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/zip',
    outputExt: 'zip',
    freeTier: true,
    icon: 'ImageDown',
    accent: 'from-violet-500/20 to-violet-500/5',
  },
  {
    slug: 'pdf-to-word',
    name: 'PDF to Word',
    tagline: 'Convert PDF to editable Word.',
    description: 'LibreOffice-based extraction. Best for digital-native PDFs.',
    category: 'convert-from',
    status: 'beta',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    outputExt: 'docx',
    freeTier: false,
    icon: 'FileText',
    accent: 'from-blue-500/20 to-blue-500/5',
  },
  {
    slug: 'pdf-to-powerpoint',
    name: 'PDF to PowerPoint',
    tagline: 'Convert PDF slides to PPTX.',
    description: 'Each PDF page becomes a slide; text and images preserved where possible.',
    category: 'convert-from',
    status: 'beta',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime:
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    outputExt: 'pptx',
    freeTier: false,
    icon: 'Presentation',
    accent: 'from-red-500/20 to-red-500/5',
  },
  {
    slug: 'pdf-to-excel',
    name: 'PDF to Excel',
    tagline: 'Pull tables out of PDFs.',
    description: 'Detects tabular regions and exports as XLSX.',
    category: 'convert-from',
    status: 'beta',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    outputExt: 'xlsx',
    freeTier: false,
    icon: 'Table',
    accent: 'from-green-500/20 to-green-500/5',
  },
  {
    slug: 'pdf-to-pdfa',
    name: 'PDF to PDF/A',
    tagline: 'Convert to ISO-archival PDF/A.',
    description: 'Ghostscript-based conversion to PDF/A-2b for long-term archival.',
    category: 'convert-from',
    status: 'beta',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: false,
    icon: 'Archive',
    accent: 'from-stone-500/20 to-stone-500/5',
  },

  // Edit & Security
  {
    slug: 'page-numbers',
    name: 'Add page numbers',
    tagline: 'Stamp page numbers onto a PDF.',
    description: 'Position, font, size, and starting number all configurable.',
    category: 'edit',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Hash',
    accent: 'from-lime-500/20 to-lime-500/5',
  },
  {
    slug: 'watermark-pdf',
    name: 'Add watermark',
    tagline: 'Stamp text or image watermarks.',
    description: 'Diagonal or horizontal text watermarks; image watermarks coming soon.',
    category: 'edit',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF_AND_IMAGES,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Stamp',
    accent: 'from-amber-500/20 to-amber-500/5',
  },
  {
    slug: 'edit-pdf',
    name: 'Edit PDF',
    tagline: 'Add text, shapes, and annotations.',
    description: 'Drop annotations, shapes, and highlights onto pages. Form-fill on Pro.',
    category: 'edit',
    status: 'beta',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Pencil',
    accent: 'from-purple-500/20 to-purple-500/5',
  },
  {
    slug: 'sign-pdf',
    name: 'Sign PDF',
    tagline: 'Place signatures on a document.',
    description: 'Type, draw, or upload a signature; place it visually on any page.',
    category: 'edit',
    status: 'beta',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'PenLine',
    accent: 'from-slate-500/20 to-slate-500/5',
  },
  {
    slug: 'protect-pdf',
    name: 'Protect PDF',
    tagline: 'Add a password to a PDF.',
    description: 'AES-256 encryption via qpdf. Owner and user passwords supported.',
    category: 'security',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Lock',
    accent: 'from-zinc-500/20 to-zinc-500/5',
  },
  {
    slug: 'unlock-pdf',
    name: 'Unlock PDF',
    tagline: 'Remove a known password.',
    description: 'Strips encryption when you supply the password. We never crack passwords.',
    category: 'security',
    status: 'live',
    multiFile: false,
    acceptedMime: PDF,
    accept: 'application/pdf,.pdf',
    outputMime: 'application/pdf',
    outputExt: 'pdf',
    freeTier: true,
    icon: 'Unlock',
    accent: 'from-zinc-500/20 to-zinc-500/5',
  },
] as const;

export const toolBySlug: Record<string, ToolDefinition> = Object.fromEntries(
  tools.map((t) => [t.slug, t]),
);

export const categories: Record<ToolCategory, { label: string; description: string }> = {
  organize: { label: 'Organize', description: 'Combine, split, and rearrange.' },
  optimize: { label: 'Optimize', description: 'Compress, repair, and OCR.' },
  'convert-to': { label: 'Convert to PDF', description: 'Bring documents into PDF.' },
  'convert-from': { label: 'Convert from PDF', description: 'Get other formats out.' },
  edit: { label: 'Edit', description: 'Annotate, sign, and stamp.' },
  security: { label: 'Security', description: 'Lock and unlock PDFs.' },
};

/** zod schemas for the per-tool options payload. Keep small and explicit. */
export const optionsSchema = {
  'merge-pdf': z.object({
    order: z.array(z.string().uuid()).min(2),
  }),
  'split-pdf': z.object({
    mode: z.enum(['ranges', 'every']).default('ranges'),
    ranges: z.string().optional(),
    everyN: z.number().int().positive().optional(),
  }),
  'remove-pages': z.object({
    pages: z.string().min(1),
  }),
  'extract-pages': z.object({
    pages: z.string().min(1),
  }),
  'organize-pdf': z.object({
    operations: z
      .array(
        z.object({
          page: z.number().int().positive(),
          rotate: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0),
          delete: z.boolean().default(false),
        }),
      )
      .min(1),
  }),
  'rotate-pdf': z.object({
    angle: z.union([z.literal(90), z.literal(180), z.literal(270)]),
    pages: z.string().optional(),
  }),
  'compress-pdf': z.object({
    preset: z.enum(['low', 'recommended', 'extreme']).default('recommended'),
  }),
  'repair-pdf': z.object({}).default({}),
  'ocr-pdf': z.object({
    language: z.string().default('eng'),
  }),
  'jpg-to-pdf': z.object({
    pageSize: z.enum(['fit', 'a4', 'letter']).default('fit'),
    orientation: z.enum(['portrait', 'landscape']).default('portrait'),
    margin: z.number().min(0).max(72).default(0),
  }),
  'word-to-pdf': z.object({}).default({}),
  'powerpoint-to-pdf': z.object({}).default({}),
  'excel-to-pdf': z.object({}).default({}),
  'html-to-pdf': z.object({
    url: z.string().url().optional(),
  }),
  'pdf-to-jpg': z.object({
    dpi: z.number().int().min(72).max(300).default(150),
  }),
  'pdf-to-word': z.object({}).default({}),
  'pdf-to-powerpoint': z.object({}).default({}),
  'pdf-to-excel': z.object({}).default({}),
  'pdf-to-pdfa': z.object({
    profile: z.enum(['1b', '2b', '3b']).default('2b'),
  }),
  'page-numbers': z.object({
    position: z
      .enum([
        'top-left',
        'top-center',
        'top-right',
        'bottom-left',
        'bottom-center',
        'bottom-right',
      ])
      .default('bottom-center'),
    fontSize: z.number().min(6).max(72).default(12),
    startAt: z.number().int().positive().default(1),
    format: z.string().default('{n}'),
  }),
  'watermark-pdf': z.object({
    text: z.string().min(1).max(200),
    opacity: z.number().min(0.05).max(1).default(0.3),
    angle: z.number().min(-90).max(90).default(-45),
    fontSize: z.number().min(8).max(200).default(48),
  }),
  'edit-pdf': z.object({
    annotations: z.array(z.unknown()).default([]),
  }),
  'sign-pdf': z.object({
    placements: z
      .array(
        z.object({
          page: z.number().int().positive(),
          x: z.number(),
          y: z.number(),
          width: z.number().positive(),
          height: z.number().positive(),
          imageRef: z.string(),
        }),
      )
      .min(1),
  }),
  'protect-pdf': z.object({
    userPassword: z.string().min(1).max(128),
    ownerPassword: z.string().min(1).max(128).optional(),
  }),
  'unlock-pdf': z.object({
    password: z.string().min(1).max(128),
  }),
} as const;

export type ToolOptions<S extends keyof typeof optionsSchema> = z.infer<(typeof optionsSchema)[S]>;
