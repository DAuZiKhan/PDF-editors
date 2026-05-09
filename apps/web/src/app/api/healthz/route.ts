import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ status: 'ok', service: 'pdforge-web', time: new Date().toISOString() });
}
