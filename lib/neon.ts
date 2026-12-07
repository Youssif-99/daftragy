import 'server-only';
import { Pool } from 'pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is not configured.');

const globalForNeon = globalThis as typeof globalThis & { neonPool?: Pool };

export const neonPool = globalForNeon.neonPool ?? new Pool({ connectionString: databaseUrl });
globalForNeon.neonPool = neonPool;