'use client';
import * as React from 'react';
import { CheckCircle2, FileIcon, Loader2, X } from 'lucide-react';
import type { ToolDefinition } from '@pdforge/shared/tools';
import { Button, Progress, UploadZone } from '@pdforge/ui';

interface UploadedFile {
  /** Local id for keying. */
  localId: string;
  file: File;
  /** Server-issued object key after upload completes. */
  key?: string;
  /** Upload progress 0-100. */
  progress: number;
  status: 'pending' | 'uploading' | 'uploaded' | 'failed';
  error?: string;
}

interface ToolRunnerProps {
  tool: ToolDefinition;
  /** Tool-specific options panel rendered next to the upload zone. */
  optionsPanel?: React.ReactNode;
  /** Callback to read current options when the user clicks Run. */
  getOptions?: () => unknown;
  /** Max bytes per file (anonymous default; will be larger when signed in). */
  maxBytes: number;
}

type RunState =
  | { phase: 'idle' }
  | { phase: 'submitting' }
  | { phase: 'queued'; jobId: string }
  | { phase: 'processing'; jobId: string; progress: number }
  | { phase: 'done'; jobId: string; downloadUrl: string; outputName: string; meta?: unknown }
  | { phase: 'failed'; reason: string };

export function ToolRunner({ tool, optionsPanel, getOptions, maxBytes }: ToolRunnerProps) {
  const [files, setFiles] = React.useState<UploadedFile[]>([]);
  const [run, setRun] = React.useState<RunState>({ phase: 'idle' });

  const handleFiles = React.useCallback(
    (incoming: File[]) => {
      const next: UploadedFile[] = incoming.map((file) => ({
        localId: crypto.randomUUID(),
        file,
        progress: 0,
        status: 'pending' as const,
      }));
      setFiles((prev) => (tool.multiFile ? [...prev, ...next] : next.slice(0, 1)));
      void uploadAll(next);
    },
    [tool.multiFile],
  );

  async function uploadAll(items: UploadedFile[]) {
    for (const item of items) {
      try {
        setFile(item.localId, { status: 'uploading' });
        const res = await fetch('/api/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tool: tool.slug,
            filename: item.file.name,
            contentType: item.file.type || 'application/octet-stream',
            size: item.file.size,
          }),
        });
        if (!res.ok) throw new Error(await readErr(res));
        const presigned = (await res.json()) as { url: string; key: string; headers: Record<string, string> };
        await uploadXhr(presigned.url, presigned.headers, item.file, (pct) =>
          setFile(item.localId, { progress: pct }),
        );
        setFile(item.localId, { status: 'uploaded', progress: 100, key: presigned.key });
      } catch (err) {
        setFile(item.localId, { status: 'failed', error: (err as Error).message });
      }
    }
  }

  function setFile(localId: string, patch: Partial<UploadedFile>) {
    setFiles((prev) => prev.map((f) => (f.localId === localId ? { ...f, ...patch } : f)));
  }

  const ready = files.length > 0 && files.every((f) => f.status === 'uploaded');
  const minMet = tool.multiFile ? files.length >= 2 : files.length === 1;

  async function startJob() {
    setRun({ phase: 'submitting' });
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: tool.slug,
          inputs: files.map((f) => ({
            key: f.key!,
            name: f.file.name,
            size: f.file.size,
            mime: f.file.type || 'application/octet-stream',
          })),
          options: getOptions?.() ?? {},
        }),
      });
      if (!res.ok) throw new Error(await readErr(res));
      const { id } = (await res.json()) as { id: string };
      setRun({ phase: 'queued', jobId: id });
      pollJob(id);
    } catch (err) {
      setRun({ phase: 'failed', reason: (err as Error).message });
    }
  }

  function pollJob(id: string) {
    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      try {
        const res = await fetch(`/api/jobs/${id}`);
        const data = (await res.json()) as {
          status: string;
          progress: number;
          downloadUrl: string | null;
          result: { outputName: string; meta?: unknown } | null;
          failedReason?: string | null;
        };
        if (data.status === 'completed' && data.downloadUrl && data.result) {
          setRun({
            phase: 'done',
            jobId: id,
            downloadUrl: data.downloadUrl,
            outputName: data.result.outputName,
            meta: data.result.meta,
          });
          return;
        }
        if (data.status === 'failed') {
          setRun({ phase: 'failed', reason: data.failedReason ?? 'job failed' });
          return;
        }
        setRun({
          phase: data.status === 'active' ? 'processing' : 'queued',
          jobId: id,
          progress: data.progress ?? 0,
        });
        setTimeout(tick, 1500);
      } catch {
        setTimeout(tick, 3000);
      }
    };
    void tick();
    return () => {
      cancelled = true;
    };
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        {run.phase === 'done' ? (
          <SuccessPanel
            url={run.downloadUrl}
            name={run.outputName}
            onReset={() => {
              setFiles([]);
              setRun({ phase: 'idle' });
            }}
          />
        ) : run.phase === 'queued' || run.phase === 'processing' || run.phase === 'submitting' ? (
          <ProcessingPanel state={run} />
        ) : (
          <UploadZone
            accept={tool.accept}
            multiple={tool.multiFile}
            maxBytes={maxBytes}
            onFiles={handleFiles}
            label={tool.multiFile ? 'Drop your files here' : 'Drop your file here'}
            sublabel={tool.multiFile ? 'or click to browse — 2 or more' : 'or click to browse'}
          />
        )}

        {files.length > 0 && run.phase === 'idle' && (
          <div className="space-y-2">
            {files.map((f) => (
              <FileRow
                key={f.localId}
                file={f}
                onRemove={() => setFiles((p) => p.filter((x) => x.localId !== f.localId))}
              />
            ))}
          </div>
        )}

        {run.phase === 'failed' && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {run.reason || 'Something went wrong.'}
          </div>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border bg-card p-5">
          <h3 className="text-base font-semibold">{tool.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{tool.description}</p>
        </div>
        {optionsPanel ? <div className="rounded-xl border bg-card p-5">{optionsPanel}</div> : null}
        <Button
          size="lg"
          className="w-full"
          disabled={!ready || !minMet || run.phase !== 'idle'}
          onClick={startJob}
        >
          {run.phase === 'idle' ? `Run ${tool.name}` : 'Working...'}
        </Button>
      </aside>
    </div>
  );
}

function FileRow({ file, onRemove }: { file: UploadedFile; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2">
      <FileIcon className="h-4 w-4 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <span className="truncate text-sm">{file.file.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(file.file.size)}</span>
        </div>
        {file.status === 'uploading' && <Progress value={file.progress} className="mt-2" />}
        {file.status === 'uploaded' && (
          <span className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" /> uploaded
          </span>
        )}
        {file.status === 'failed' && <span className="text-xs text-destructive">{file.error}</span>}
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        aria-label="Remove"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function ProcessingPanel({
  state,
}: {
  state: Extract<RunState, { phase: 'queued' | 'processing' | 'submitting' }>;
}) {
  const progress = state.phase === 'processing' ? state.progress : 0;
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border bg-card p-10 text-center">
      <Loader2 className="mb-4 h-8 w-8 animate-spin text-primary" />
      <h3 className="text-base font-semibold">
        {state.phase === 'submitting' ? 'Sending to queue...' : state.phase === 'queued' ? 'Queued' : 'Processing'}
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">This usually takes a few seconds.</p>
      {state.phase === 'processing' && (
        <Progress value={progress} className="mt-6 w-full max-w-sm" />
      )}
    </div>
  );
}

function SuccessPanel({ url, name, onReset }: { url: string; name: string; onReset: () => void }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-10 text-center">
      <CheckCircle2 className="mb-4 h-10 w-10 text-emerald-500" />
      <h3 className="text-lg font-semibold">Done!</h3>
      <p className="mt-1 text-sm text-muted-foreground">Your file is ready.</p>
      <div className="mt-6 flex items-center gap-3">
        <Button asChild size="lg">
          <a href={url} download={name}>
            Download {name}
          </a>
        </Button>
        <Button variant="ghost" size="lg" onClick={onReset}>
          Start over
        </Button>
      </div>
    </div>
  );
}

function uploadXhr(
  url: string,
  headers: Record<string, string>,
  file: File,
  onProgress: (pct: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`upload failed: ${xhr.status}`)));
    xhr.onerror = () => reject(new Error('network error'));
    xhr.send(file);
  });
}

async function readErr(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { error?: string };
    return j.error ?? `${res.status}`;
  } catch {
    return `${res.status}`;
  }
}

function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(0)} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${(b / 1024 ** 3).toFixed(2)} GB`;
}
