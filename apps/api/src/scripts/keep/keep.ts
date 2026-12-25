import { createDb } from '@/common/db/db-client';
import type { FetchLike } from '@/common/infra/http/db-fetch';
import { serverDb, type SupabaseEnv } from '@/config/env/env.supabase';
import { reasonOf as reasonOfRead } from '@/scripts/read-row';
import { KeepError } from './keep.error';
import { KeepRepo } from './keep.repo';
import { RecordText } from './keep.schemas';
import type { Comparison, KeptTable, SumsByName } from './keep.types';
import { OPEN_ANSWER, openAnswer } from './open-answer';
import { difference, joined, sumsOf, sumsOfRows } from './sums';
import { KEPT_TABLES } from './tables';

const DEADLINE_MS = 10_000;

const TABLES: KeptTable[] = Object.entries(KEPT_TABLES).map(([table, columns]) => ({
  table,
  ...columns,
}));

async function sumsNow(env: SupabaseEnv, base?: FetchLike): Promise<SumsByName> {
  const repo = new KeepRepo(createDb({ ...serverDb(env), timeoutMs: DEADLINE_MS, base }));
  const read = async (kept: KeptTable) => sumsOfRows(kept, await repo.rows(kept));
  const tables = await Promise.all(TABLES.map(read));
  const sums = joined([...tables, sumsOf(OPEN_ANSWER, await openAnswer(DEADLINE_MS, base))]);
  // Row level security answers a publishable key with an empty list, not with an error.
  if (!Object.keys(sums).some((name) => name.startsWith('settings/')))
    throw new KeepError('no settings came back: is it the secret key?');
  return sums;
}

/** The record as text: names and check sums. */
export async function record(env: SupabaseEnv, base?: FetchLike): Promise<string> {
  return `${JSON.stringify({ version: 1, sums: await sumsNow(env, base) })}\n`;
}

/** What differs between a record and now. */
export async function compare(
  { env, before }: { env: SupabaseEnv; before: string },
  base?: FetchLike,
): Promise<Comparison> {
  const kept = RecordText.safeParse(before);
  if (!kept.success) throw new KeepError('this is not a record of `keep record`');
  return difference({ before: kept.data.sums, now: await sumsNow(env, base) });
}

/** One line for the screen; an error it does not know may hold a value, so stays unnamed. */
export const reasonOf = (e: unknown): string =>
  e instanceof KeepError ? e.message : reasonOfRead(e);
