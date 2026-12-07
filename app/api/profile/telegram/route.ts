import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { neonPool } from '@/lib/neon';

export async function PUT(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const chatId =
    payload && typeof payload === 'object' && 'chat_id' in payload
      ? String(payload.chat_id).trim()
      : '';
  if (!/^-?\d{5,20}$/.test(chatId)) {
    return NextResponse.json({ error: 'invalid_chat_id' }, { status: 400 });
  }

  const { rows } = await neonPool.query<{ id: string; chat_id: string }>(
    `INSERT INTO profiles (id, chat_id)
     VALUES ($1, $2)
     ON CONFLICT (id) DO UPDATE SET chat_id = EXCLUDED.chat_id
     RETURNING id, chat_id`,
    [user.id, chatId],
  );

  return NextResponse.json(rows[0]);
}