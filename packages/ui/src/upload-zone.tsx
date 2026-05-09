'use client';
import * as React from 'react';
import { UploadCloud } from 'lucide-react';
import { cn } from './cn';

export interface UploadZoneProps {
  accept: string;
  multiple?: boolean;
  /** Max bytes per file (client-side hint; server enforces). */
  maxBytes?: number;
  onFiles: (files: File[]) => void;
  className?: string;
  label?: string;
  sublabel?: string;
}

export function UploadZone({
  accept,
  multiple = false,
  maxBytes,
  onFiles,
  className,
  label = 'Drop files here',
  sublabel = 'or click to browse',
}: UploadZoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleFiles = React.useCallback(
    (files: FileList | null) => {
      if (!files) return;
      const arr = Array.from(files);
      if (maxBytes) {
        const oversize = arr.find((f) => f.size > maxBytes);
        if (oversize) {
          setError(`"${oversize.name}" exceeds the ${formatBytes(maxBytes)} limit.`);
          return;
        }
      }
      setError(null);
      onFiles(arr);
    },
    [maxBytes, onFiles],
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={cn(
        'group relative flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-card/50 px-6 py-10 text-center transition-all hover:border-primary/60 hover:bg-accent/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        dragging && 'border-primary bg-primary/5',
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="rounded-full bg-primary/10 p-3 text-primary">
        <UploadCloud className="h-8 w-8" />
      </div>
      <p className="mt-4 text-base font-medium text-foreground">{label}</p>
      <p className="mt-1 text-sm text-muted-foreground">{sublabel}</p>
      {maxBytes ? (
        <p className="mt-3 text-xs text-muted-foreground">Max {formatBytes(maxBytes)} per file</p>
      ) : null}
      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(0)} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(0)} MB`;
  return `${(b / 1024 ** 3).toFixed(1)} GB`;
}
