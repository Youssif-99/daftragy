import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { neonPool } from '@/lib/neon';

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const from = new URL(request.url).searchParams.get('from');
  const fromDate = from ? new Date(from) : null;
  if (!fromDate || Number.isNaN(fromDate.getTime())) {
    return NextResponse.json({ error: 'invalid_period_start' }, { status: 400 });
  }

  const { rows: profiles } = await neonPool.query<{ chat_id: string | null }>(
    'SELECT chat_id FROM profiles WHERE id = $1',
    [user.id],
  );
  const chatId = profiles[0]?.chat_id;
  if (!chatId) return NextResponse.json({ status: 'unlinked', transactions: [] });

  const { rows } = await neonPool.query(
    `SELECT id, created_at, type, item, qty, amount, note, raw_text
     FROM transactions
     WHERE chat_id = $1 AND created_at >= $2
     ORDER BY created_at DESC
     LIMIT 1000`,
    [chatId, fromDate.toISOString()],
  );

  return NextResponse.json({ status: 'ready', transactions: rows });
}