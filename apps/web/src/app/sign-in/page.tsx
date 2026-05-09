import Link from 'next/link';
import { Button, Input, Label } from '@pdforge/ui';

// TODO(stub): real auth lands in Phase 4 (NextAuth + email magic link + Google + GitHub).
export default function SignInPage() {
  return (
    <div className="container-narrow flex min-h-[60vh] items-center py-16">
      <div className="mx-auto w-full max-w-sm rounded-2xl border bg-card p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">We'll email you a magic link.</p>
        <form className="mt-6 space-y-4" action="/api/auth/signin" method="post">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required placeholder="you@example.com" />
          </div>
          <Button size="lg" className="w-full" type="submit">
            Send magic link
          </Button>
        </form>
        <div className="my-6 text-center text-xs uppercase text-muted-foreground">or</div>
        <div className="space-y-2">
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href="/api/auth/signin/google">Continue with Google</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href="/api/auth/signin/github">Continue with GitHub</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
