import { NextResponse } from 'next/server';
import { parseTelegramLinkRequest } from '@/lib/telegram-link';
import { neonPool } from '@/lib/neon';

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const parsed = parseTelegramLinkRequest(payload);
  if (!parsed) {
    return NextResponse.json({ ok: false, error: 'not_a_link_command' }, { status: 200 });
  }

  const client = await neonPool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query<{ user_id: string }>(
      `SELECT user_id FROM link_codes
       WHERE code = $1 AND used IS NOT TRUE AND expires_at > now()
       FOR UPDATE`,
      [parsed.code],
    );
    const userId = rows[0]?.user_id;
    if (!userId) {
      await client.query('ROLLBACK');
      return NextResponse.json({ ok: false, error: 'invalid_code' }, { status: 400 });
    }

    await client.query(
      'UPDATE profiles SET chat_id = NULL WHERE id <> $1 AND chat_id = $2',
      [userId, parsed.chatId],
    );
    await client.query(
      `INSERT INTO profiles (id, chat_id) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET chat_id = EXCLUDED.chat_id`,
      [userId, parsed.chatId],
    );
    await client.query('UPDATE link_codes SET used = true WHERE code = $1', [parsed.code]);
    await client.query('COMMIT');
  } catch {
    await client.query('ROLLBACK');
    return NextResponse.json(
      { ok: false, error: 'database_error' },
      { status: 500 },
    );
  } finally {
    client.release();
  }

  return NextResponse.json({ ok: true });
}
