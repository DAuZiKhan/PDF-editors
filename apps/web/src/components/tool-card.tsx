import Link from 'next/link';
import * as Icons from 'lucide-react';
import type { ToolDefinition } from '@pdforge/shared/tools';
import { cn } from '@pdforge/ui';

export function ToolCard({ tool }: { tool: ToolDefinition }) {
  const Icon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[tool.icon] ?? Icons.FileText;
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-0 bg-gradient-to-br opacity-50 transition-opacity group-hover:opacity-100',
          tool.accent,
        )}
      />
      <div className="relative">
        <div className="mb-4 grid h-10 w-10 place-items-center rounded-lg bg-background/80 text-primary shadow-sm">
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold tracking-tight">{tool.name}</h3>
          {tool.status === 'beta' && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-600 dark:text-amber-400">
              Beta
            </span>
          )}
          {!tool.freeTier && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
              Pro
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{tool.tagline}</p>
      </div>
    </Link>
  );
}
