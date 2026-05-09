import { NextResponse } from 'next/server';
import { Job } from 'bullmq';
import { jobQueue } from '@/lib/queue';
import { currentSession } from '@/lib/session';
import { presignDownload } from '@pdforge/shared';

export const runtime = 'nodejs';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const session = await currentSession();
  const job: Job | undefined = await jobQueue().getJob(id);
  if (!job) return NextResponse.json({ error: 'not-found' }, { status: 404 });

  const data = job.data as { sessionId: string; userId: string | null };
  if (data.sessionId !== session.id && data.userId !== session.userId) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const state = await job.getState();
  const progress = typeof job.progress === 'number' ? job.progress : 0;
  const result = job.returnvalue as
    | { outputKey: string; outputName: string; outputMime: string; outputSize: number; meta?: unknown }
    | undefined;

  let downloadUrl: string | null = null;
  if (state === 'completed' && result) {
    const presigned = await presignDownload({
      key: result.outputKey,
      filename: result.outputName,
      contentType: result.outputMime,
    });
    downloadUrl = presigned.url;
  }

  return NextResponse.json({
    id: job.id,
    status: state,
    progress,
    failedReason: job.failedReason ?? null,
    result: result ?? null,
    downloadUrl,
  });
}
