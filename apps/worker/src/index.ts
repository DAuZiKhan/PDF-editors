import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import {
  childLogger,
  env,
  jobDescriptorSchema,
  QUEUE_NAME,
  toolBySlug,
  type JobResult,
} from '@pdforge/shared';
import { handlerFor } from './handlers/index';

const log = childLogger({ component: 'worker' });
const e = env();

const connection = new IORedis(e.REDIS_URL, { maxRetriesPerRequest: null });

const worker = new Worker(
  QUEUE_NAME,
  async (job): Promise<JobResult> => {
    const desc = jobDescriptorSchema.parse(job.data);
    const tool = toolBySlug[desc.tool];
    if (!tool) throw new Error(`unknown tool: ${desc.tool}`);
    const handler = handlerFor(tool.slug);
    const jobLog = log.child({ jobId: desc.id, tool: desc.tool });
    jobLog.info({ inputs: desc.inputs.length }, 'job start');
    const start = Date.now();
    const result = await handler({
      descriptor: desc,
      tool,
      reportProgress: async (pct: number) => {
        await job.updateProgress(Math.max(0, Math.min(100, Math.round(pct))));
      },
      log: jobLog,
    });
    jobLog.info({ ms: Date.now() - start, outputBytes: result.outputSize }, 'job done');
    return result;
  },
  {
    connection,
    concurrency: e.WORKER_CONCURRENCY,
    autorun: true,
  },
);

worker.on('failed', (job, err) => {
  log.error({ jobId: job?.id, err: err.message, stack: err.stack }, 'job failed');
});
worker.on('completed', (job) => {
  log.debug({ jobId: job.id }, 'completed');
});
worker.on('error', (err) => {
  log.error({ err: err.message }, 'worker error');
});

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

async function shutdown() {
  log.info('shutting down');
  await worker.close();
  await connection.quit();
  process.exit(0);
}

log.info({ concurrency: e.WORKER_CONCURRENCY }, 'PDForge worker online');
