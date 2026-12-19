import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';

// Migration 20261228000710 against the real database, every test rolled back (nothing is
// delivered): an admin save that raises an app's lowest build enqueues app.min_build_raised once;
// the same value, a lower one or 0 enqueue nothing.

interface Raised {
  side: string;
  min_build: number;
}

// ::text::jsonb: a bare ::jsonb makes postgres.js serialise the string again.
const json = (v: unknown) => JSON.stringify(v);

/** The events this transaction enqueued: now() is the transaction's start. */
const raised = async (tx: Tx) =>
  (
    await tx<{ payload: Raised }[]>`
      select payload from public.domain_events
      where kind = 'app.min_build_raised' and occurred_at = now() order by id`
  ).map((r) => r.payload);

/** An admin save (config_set) at the row's current version; an absent row is version 0. */
async function save(tx: Tx, key: string, value: number | null): Promise<void> {
  const [row] = await tx<{ v: string }[]>`
    select version::text as v from public.settings where key = ${key}`;
  const change = [{ key, value, expected_version: Number(row?.v ?? 0) }];
  await tx`select public.config_set(${json(change)}::text::jsonb, null)`;
}

const SIDES = [
  ['staff', 'app_min_build_staff'],
  ['family', 'app_min_build_family'],
] as const;

test.describe('app min build push event (20261228000710)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [side, key] of SIDES) {
    test(`${key}: a raise enqueues one event; the same, lower or 0 enqueue none`, async () => {
      await rolledBack(async (tx) => {
        await save(tx, key, null);
        await save(tx, key, 5);
        expect(await raised(tx)).toEqual([{ side, min_build: 5 }]);
        for (const value of [5, 3, 0]) await save(tx, key, value);
        expect(await raised(tx)).toHaveLength(1);
      });
    });
  }
});
