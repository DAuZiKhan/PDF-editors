import { NextResponse } from 'next/server';
import { z } from 'zod';
import { env, presignUpload, toolBySlug } from '@pdforge/shared';
import { currentSession, ipFromHeaders } from '@/lib/session';
import { checkAnonLimit, checkUserLimit } from '@/lib/rate-limit';
import { logger } from '@pdforge/shared';

export const runtime = 'nodejs';

const bodySchema = z.object({
  tool: z.string().min(1),
  filename: z.string().min(1).max(512),
  contentType: z.string().min(1).max(255),
  size: z.number().int().nonnegative(),
});

export async function POST(req: Request) {
  const session = await currentSession();
  const ip = ipFromHeaders(req.headers);

  const limit = session.userId
    ? await checkUserLimit(`user:${session.userId}`)
    : await checkAnonLimit(`anon:${ip ?? session.id}`);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'rate-limited', resetAt: limit.resetAt }, { status: 429 });
  }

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

  const maxBytes = session.userId ? env().MAX_UPLOAD_BYTES_PRO : env().MAX_UPLOAD_BYTES_FREE;
  if (body.size > maxBytes) {
    return NextResponse.json(
      { error: 'too-large', maxBytes },
      { status: 413 },
    );
  }

  if (!tool.acceptedMime.includes(body.contentType as typeof tool.acceptedMime[number])) {
    return NextResponse.json({ error: 'mime-not-allowed' }, { status: 415 });
  }

  const presigned = await presignUpload({
    filename: body.filename,
    contentType: body.contentType,
    maxBytes,
    ownerId: session.userId ?? session.id,
  });

  logger.info({ tool: tool.slug, sessionId: session.id, ip, key: presigned.key }, 'presigned upload');

  return NextResponse.json(presigned);
}
