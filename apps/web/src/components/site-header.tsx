'use client';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Moon, Sun, FileText } from 'lucide-react';
import { Button } from '@pdforge/ui';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="container-narrow flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <FileText className="h-4 w-4" />
          </span>
          <span>PDForge</span>
        </Link>
        <nav className="flex items-center gap-1">
          <Link href="/#tools" className="hidden px-3 py-2 text-sm text-muted-foreground hover:text-foreground sm:inline">
            Tools
          </Link>
          <Link href="/pricing" className="hidden px-3 py-2 text-sm text-muted-foreground hover:text-foreground sm:inline">
            Pricing
          </Link>
          <ThemeToggle />
          <Button asChild size="sm" variant="ghost">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/sign-up">Get started</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
