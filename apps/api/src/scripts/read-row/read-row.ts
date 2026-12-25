import { ZodError } from 'zod';
import { createDb } from '@/common/db/db-client';
import type { FetchLike } from '@/common/infra/http/db-fetch';
import { serverDb, type SupabaseEnv } from '@/config/env/env.supabase';
import { RowCheckError } from './read-row.error';
import { RowCheckRepo } from './read-row.repo';

const DEADLINE_MS = 10_000;

/** Reads one row with the settings the containers get, or throws. */
export async function rowCheck(env: SupabaseEnv, base?: FetchLike): Promise<void> {
  const db = createDb({ ...serverDb(env), timeoutMs: DEADLINE_MS, base });
  const rows = await new RowCheckRepo(db).rows(DEADLINE_MS);
  // Row level security answers a publishable key with an empty list, not with an error.
  if (rows === 0) throw new RowCheckError('no row came back: is it the secret key?');
}

const settingsOf = (e: ZodError): string =>
  [...new Set(e.issues.map((issue) => issue.path.join('.')))].join(', ');

/** One line for the deploy's log; an error it does not know may hold a value, so stays unnamed. */
export function reasonOf(e: unknown): string {
  if (e instanceof ZodError) return `wrong settings: ${settingsOf(e)}`;
  return e instanceof RowCheckError ? e.message : 'unknown error';
}
