import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';

const COOKIE = 'pdforge_sid';

export interface SessionInfo {
  /** Always set; falls back to anonymous id when no user is signed in. */
  id: string;
  userId: string | null;
}

/**
 * For now, anonymous-only. When auth lands, the userId field is filled from
 * the Auth.js session. The cookie is still useful as a stable per-browser
 * identifier for rate limiting and storage prefixes.
 */
export async function currentSession(): Promise<SessionInfo> {
  const jar = await cookies();
  let id = jar.get(COOKIE)?.value;
  if (!id) {
    id = `anon-${randomUUID()}`;
    jar.set(COOKIE, id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return { id, userId: null };
}

export function ipFromHeaders(headers: Headers): string | null {
  const xff = headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0]!.trim();
  const real = headers.get('x-real-ip');
  if (real) return real.trim();
  return null;
}
