import { z } from 'zod';

export const jobInputFileSchema = z.object({
  /** Object key in S3 / Spaces. Generated server-side, not user-supplied. */
  key: z.string().min(1),
  /** Original filename, used for display + output naming. */
  name: z.string().min(1).max(512),
  /** Bytes; cross-checked server-side post-upload. */
  size: z.number().int().nonnegative(),
  /** Client-reported MIME; server re-checks via magic bytes before processing. */
  mime: z.string().min(1).max(255),
});

export type JobInputFile = z.infer<typeof jobInputFileSchema>;

export const jobStatusSchema = z.enum([
  'queued',
  'processing',
  'done',
  'failed',
  'cancelled',
]);
export type JobStatus = z.infer<typeof jobStatusSchema>;

export const jobDescriptorSchema = z.object({
  id: z.string().uuid(),
  tool: z.string().min(1),
  inputs: z.array(jobInputFileSchema).min(1),
  /** Tool-specific options; shape validated against `optionsSchema[tool]`. */
  options: z.unknown(),
  /** Owner — user id or null for anonymous (in which case sessionId is set). */
  userId: z.string().nullable(),
  sessionId: z.string().min(1),
  ip: z.string().nullable(),
  createdAt: z.string().datetime(),
});

export type JobDescriptor = z.infer<typeof jobDescriptorSchema>;

export interface JobResult {
  outputKey: string;
  outputName: string;
  outputMime: string;
  outputSize: number;
  /** Free-form metadata returned to UI (page counts, savings, etc.). */
  meta?: Record<string, unknown>;
}

export interface JobRecord extends JobDescriptor {
  status: JobStatus;
  progress: number;
  result?: JobResult;
  error?: { code: string; message: string };
  startedAt?: string;
  finishedAt?: string;
}

export const QUEUE_NAME = 'pdforge.jobs';
