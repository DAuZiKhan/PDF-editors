import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  jobInputFileSchema,
  toolBySlug,
  optionsSchema,
  headObject,
  logger,
} from '@pdforge/shared';
import { jobQueue } from '@/lib/queue';
import { currentSession, ipFromHeaders } from '@/lib/session';

export const runtime = 'nodejs';

const bodySchema = z.object({
  tool: z.string().min(1),
  inputs: z.array(jobInputFileSchema).min(1).max(50),
  options: z.unknown().optional(),
});

export async function POST(req: Request) {
  const session = await currentSession();
  const ip = ipFromHeaders(req.headers);
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: 'invalid-body' }, { status: 400 });
  }

  const tool = toolBySlug[body.tool];
  if (!tool) return NextResponse.json({ error: 'unknown-tool' }, { status: 404 });
  if (!tool.freeTier && !session.userId) {
    return NextResponse.json({ error: 'pro-required' }, { status: 402 });
  }
  if (!tool.multiFile && body.inputs.length !== 1) {
    return NextResponse.json({ error: 'expected-one-input' }, { status: 400 });
  }

  // Confirm each input actually exists and matches owner prefix.
  const ownerPrefix = `inputs/${session.userId ?? session.id}/`;
  for (const input of body.inputs) {
    if (!input.key.startsWith(ownerPrefix)) {
      return NextResponse.json({ error: 'forbidden-key' }, { status: 403 });
    }
    const head = await headObject(input.key);
    if (!head) {
      return NextResponse.json({ error: 'upload-not-found', key: input.key }, { status: 400 });
    }
  }

  const optionsResult = optionsSchema[tool.slug as keyof typeof optionsSchema]?.safeParse(
    body.options ?? {},
  );
  if (optionsResult && !optionsResult.success) {
    return NextResponse.json(
      { error: 'invalid-options', details: optionsResult.error.flatten() },
      { status: 400 },
    );
  }

  const id = randomUUID();
  const descriptor = {
    id,
    tool: tool.slug,
    inputs: body.inputs,
    options: optionsResult?.data ?? {},
    userId: session.userId,
    sessionId: session.id,
    ip,
    createdAt: new Date().toISOString(),
  };

  await jobQueue().add(tool.slug, descriptor, {
    jobId: id,
    attempts: 2,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: { age: 3600, count: 1000 },
    removeOnFail: { age: 86_400, count: 1000 },
  });
  logger.info({ id, tool: tool.slug, sessionId: session.id }, 'job queued');

  return NextResponse.json({ id, status: 'queued' });
}
