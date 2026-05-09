import Link from 'next/link';
import { ArrowRight, Shield, Zap, Lock } from 'lucide-react';
import { tools, categories, type ToolCategory } from '@pdforge/shared/tools';
import { Button } from '@pdforge/ui';
import { ToolCard } from '@/components/tool-card';

export default function HomePage() {
  return (
    <>
      <Hero />
      <ToolsGrid />
      <Pillars />
    </>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-primary/15 via-background to-background" />
      <div className="container-narrow py-20 text-center sm:py-28">
        <h1 className="mx-auto max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
          Every PDF tool you need.{' '}
          <span className="bg-gradient-to-r from-primary to-rose-400 bg-clip-text text-transparent">
            One clean, fast app.
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-pretty text-lg text-muted-foreground">
          Merge, split, compress, convert, sign and protect PDFs in seconds. Files are
          encrypted in transit and auto-deleted after 2 hours.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="#tools">
              Browse tools <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href="/pricing">See pricing</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function ToolsGrid() {
  const order: ToolCategory[] = ['organize', 'optimize', 'convert-to', 'convert-from', 'edit', 'security'];
  return (
    <section id="tools" className="container-narrow py-16">
      {order.map((cat) => {
        const list = tools.filter((t) => t.category === cat);
        if (list.length === 0) return null;
        return (
          <div key={cat} className="mb-14">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">{categories[cat].label}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{categories[cat].description}</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((t) => (
                <ToolCard key={t.slug} tool={t} />
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Pillars() {
  const items = [
    { icon: Zap, title: 'Fast', body: 'Heavy operations run on a worker queue. Your browser stays snappy.' },
    { icon: Shield, title: 'Private', body: 'Files auto-delete after 2 hours. Signed URLs only. No third-party trackers.' },
    { icon: Lock, title: 'Secure', body: 'Magic-byte validation, malicious-PDF scanning, AES-256 password protection.' },
  ];
  return (
    <section className="border-t bg-muted/30 py-16">
      <div className="container-narrow grid gap-6 sm:grid-cols-3">
        {items.map((item) => (
          <div key={item.title} className="rounded-xl border bg-card p-6">
            <div className="mb-3 grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
              <item.icon className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-semibold">{item.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
