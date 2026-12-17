import { PRICE_TABLE_V1 } from '@ab/money';
import { priceListVersionsSchema } from '@ab/shared';
import type { Page } from '@playwright/test';
import { isDeepStrictEqual } from 'node:util';
import type postgres from 'postgres';
import { API, bearer } from '../core/messages';
import { withSql } from '../core/schedule';

// Price versions (docs/71 Part 4). A version is never edited or deleted, and the database is
// reset only once per run (global setup), so a spec that publishes one publishes version 1's
// prices again afterwards: the specs after it quote version 1.

/** Version 1's id: the seeded price list. */
export async function firstVersionId(): Promise<string> {
  const [row] = await withSql((sql) => sql<{ id: string }[]>`
    select id from public.price_lists where version = 1`);
  if (!row) throw new Error('price list version 1 missing');
  return row.id;
}

/** What the backfill does for a student who already paid: pins them to version 1. */
export async function pinStudent(studentId: string, priceListId: string): Promise<void> {
  await withSql((sql) => sql`
    update public.students set price_list_id = ${priceListId} where id = ${studentId}`);
}

/** Publishes version 1's prices as the newest version, unless they already are. */
export async function restoreFirstPrices(page: Page): Promise<void> {
  const headers = await bearer(page);
  const res = await page.request.get(`${API}/price-lists`, { headers });
  const { versions } = priceListVersionsSchema.parse(await res.json());
  const [newest] = versions;
  if (!newest || isDeepStrictEqual(newest.data, PRICE_TABLE_V1)) return;
  const data = {
    data: PRICE_TABLE_V1,
    note: 'e2e restore',
    clientRequestId: crypto.randomUUID(),
    basedOn: newest.id,
  };
  const published = await page.request.post(`${API}/price-lists`, { headers, data });
  if (!published.ok()) throw new Error(`restore publish failed: ${published.status()}`);
}

/**
 * resetDb's wipe: price_lists refuses every change (20261217000400), so its triggers are off only
 * for the truncate and version 1, seeded by that migration, is put back; later versions are gone.
 */
export async function truncateKeepingFirstPrices(
  sql: postgres.Sql,
  tables: string[],
): Promise<void> {
  await sql.begin(async (tx) => {
    await tx`alter table public.price_lists disable trigger user`;
    await tx`create temp table kept_price_list on commit drop as
      select * from public.price_lists where version = 1`;
    if (tables.length) await tx.unsafe(`truncate ${tables.join(', ')} restart identity cascade`);
    await tx`insert into public.price_lists select * from kept_price_list`;
    await tx`alter table public.price_lists enable trigger user`;
  });
}
