import { Queue, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import { env, QUEUE_NAME } from '@pdforge/shared';

let cachedRedis: IORedis | undefined;
let cachedQueue: Queue | undefined;
let cachedEvents: QueueEvents | undefined;

export function redis(): IORedis {
  if (cachedRedis) return cachedRedis;
  cachedRedis = new IORedis(env().REDIS_URL, { maxRetriesPerRequest: null });
  return cachedRedis;
}

export function jobQueue(): Queue {
  if (cachedQueue) return cachedQueue;
  cachedQueue = new Queue(QUEUE_NAME, { connection: redis() });
  return cachedQueue;
}

export function queueEvents(): QueueEvents {
  if (cachedEvents) return cachedEvents;
  cachedEvents = new QueueEvents(QUEUE_NAME, { connection: redis() });
  return cachedEvents;
}
