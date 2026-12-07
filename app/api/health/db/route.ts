import { NextResponse } from 'next/server';
import { neonPool } from '@/lib/neon';

export async function GET() {
  try {
    await neonPool.query('SELECT 1');
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}