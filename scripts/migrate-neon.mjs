import { readFile } from 'node:fs/promises';
import nextEnv from '@next/env';
import pg from 'pg';

nextEnv.loadEnvConfig(process.cwd());

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_URL_UNPOOLED or DATABASE_URL before migrating.');

const pool = new pg.Pool({ connectionString });

try {
  const migration = await readFile(
    new URL('../neon/migrations/001_initial_schema.sql', import.meta.url),
    'utf8',
  );
  await pool.query(migration);
  console.log('Applied Neon migration 001_initial_schema.sql.');
} finally {
  await pool.end();
}