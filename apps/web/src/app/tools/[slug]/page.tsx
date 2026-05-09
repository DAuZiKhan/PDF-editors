import { notFound } from 'next/navigation';
import Link from 'next/link';
import * as Icons from 'lucide-react';
import type { Metadata } from 'next';
import { ChevronLeft } from 'lucide-react';
import { tools, toolBySlug } from '@pdforge/shared/tools';
import { env } from '@pdforge/shared';
import { ToolPageClient } from '@/components/tool-page-client';

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return tools.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tool = toolBySlug[slug];
  if (!tool) return { title: 'Tool not found' };
  return {
    title: tool.name,
    description: tool.tagline,
  };
}

export default async function ToolPage({ params }: Props) {
  const { slug } = await params;
  const tool = toolBySlug[slug];
  if (!tool) notFound();

  const Icon =
    (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[tool.icon] ??
    Icons.FileText;

  const maxBytes = env().MAX_UPLOAD_BYTES_FREE;

  return (
    <div className="container-narrow py-10">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" />
        All tools
      </Link>
      <header className="mb-8 flex items-start gap-4">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{tool.name}</h1>
          <p className="mt-1 text-muted-foreground">{tool.tagline}</p>
        </div>
      </header>
      <ToolPageClient tool={tool} maxBytes={maxBytes} />
    </div>
  );
}
