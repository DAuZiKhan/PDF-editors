import { z } from 'zod';

/**
 * Server-side environment. Parsed once on first import; throws fast on misconfig.
 * Don't import this from client components — it'll leak server vars into the bundle.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  NEXT_PUBLIC_APP_NAME: z.string().default('PDForge'),

  DATABASE_URL: z.string().min(1).default('postgres://pdforge:pdforge@localhost:5432/pdforge'),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),

  S3_ENDPOINT: z.string().url().default('http://localhost:9000'),
  S3_REGION: z.string().default('us-east-1'),
  S3_BUCKET: z.string().default('pdforge'),
  S3_ACCESS_KEY: z.string().default('pdforge'),
  S3_SECRET_KEY: z.string().default('pdforge-secret'),
  S3_FORCE_PATH_STYLE: z
    .string()
    .default('true')
    .transform((v) => v === 'true'),

  FILE_TTL_SECONDS: z.coerce.number().int().positive().default(7200),
  MAX_UPLOAD_BYTES_FREE: z.coerce.number().int().positive().default(26_214_400),
  MAX_UPLOAD_BYTES_PRO: z.coerce.number().int().positive().default(209_715_200),

  AUTH_SECRET: z.string().default('dev-only-secret-change-me'),
  AUTH_URL: z.string().url().default('http://localhost:3000'),

  RATE_LIMIT_ANON_PER_HOUR: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_USER_PER_HOUR: z.coerce.number().int().positive().default(60),

  WORKER_CONCURRENCY: z.coerce.number().int().positive().default(4),
  WORKER_TMP_DIR: z.string().default('/tmp/pdforge'),

  GHOSTSCRIPT_BIN: z.string().default('gs'),
  QPDF_BIN: z.string().default('qpdf'),
  TESSERACT_BIN: z.string().default('tesseract'),
  LIBREOFFICE_BIN: z.string().default('libreoffice'),

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}
