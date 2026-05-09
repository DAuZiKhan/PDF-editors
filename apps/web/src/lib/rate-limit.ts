import { redis } from './queue';
import { env } from '@pdforge/shared';

/**
 * Simple per-key sliding-window counter via Redis. Returns whether the
 * request is allowed and the remaining quota.
 */
export async function rateLimit(args: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const r = redis();
  const now = Math.floor(Date.now() / 1000);
  const bucket = `rl:${args.key}:${Math.floor(now / args.windowSeconds)}`;
  const count = await r.incr(bucket);
  if (count === 1) {
    await r.expire(bucket, args.windowSeconds);
  }
  const remaining = Math.max(0, args.limit - count);
  return {
    allowed: count <= args.limit,
    remaining,
    resetAt: (Math.floor(now / args.windowSeconds) + 1) * args.windowSeconds,
  };
}

export async function checkAnonLimit(key: string) {
  return rateLimit({
    key,
    limit: env().RATE_LIMIT_ANON_PER_HOUR,
    windowSeconds: 3600,
  });
}

export async function checkUserLimit(key: string) {
  return rateLimit({
    key,
    limit: env().RATE_LIMIT_USER_PER_HOUR,
    windowSeconds: 3600,
  });
}
