CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY,
  chat_id text
);

CREATE TABLE IF NOT EXISTS transactions (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  chat_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  type text NOT NULL CHECK (type IN ('sale', 'expense')),
  item text,
  qty numeric NOT NULL DEFAULT 0,
  amount numeric NOT NULL DEFAULT 0,
  note text,
  raw_text text
);

CREATE INDEX IF NOT EXISTS transactions_chat_created_at_idx
  ON transactions (chat_id, created_at DESC);

CREATE TABLE IF NOT EXISTS link_codes (
  code text PRIMARY KEY,
  user_id uuid NOT NULL,
  used boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL
);