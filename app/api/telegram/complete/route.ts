import { NextResponse } from 'next/server';
import { isTelegramAuthFresh, verifyTelegramLogin } from '@/lib/telegram-auth';
import type { TelegramWidgetUser } from '@/lib/telegram-widget';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { neonPool } from '@/lib/neon';

export async function POST(request: Request) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!botToken) {
    return NextResponse.json({ ok: false, error: 'bot_token_missing' }, { status: 500 });
  }

  let payload: TelegramWidgetUser;
  try {
    payload = (await request.json()) as TelegramWidgetUser;
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  if (!payload?.id || !payload.hash || !payload.auth_date) {
    return NextResponse.json({ ok: false, error: 'invalid_payload' }, { status: 400 });
  }

  if (!isTelegramAuthFresh(Number(payload.auth_date)) || !verifyTelegramLogin(payload, botToken)) {
    return NextResponse.json({ ok: false, error: 'invalid_telegram_login' }, { status: 403 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const chatId = String(payload.id);
  try {
    await neonPool.query(
      `INSERT INTO profiles (id, chat_id)
       VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET chat_id = EXCLUDED.chat_id`,
      [user.id, chatId],
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'profile_update_failed' },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, chat_id: chatId });
}
