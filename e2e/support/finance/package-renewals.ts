import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Tx } from '../core/rls';
import { childRow, lessonRun, packageRow } from '../teaching/lesson-rows';
import type { FinishedPackage, PackageCase, RenewalNote } from './package-renewals.types';

// Helpers of e2e/tests/finance/package-renewals*.sql.spec.ts (migration package_renewals).

const MIGRATION = fileURLToPath(
  new URL(
    '../../../packages/db/supabase/migrations/20261230000300_package_renewals.sql',
    import.meta.url,
  ),
);

/** The whole migration once more, inside the transaction of the test. */
export const rerunMigration = (tx: Tx) => tx.unsafe(readFileSync(MIGRATION, 'utf8'));

const FINISHED = { price: 200, total: 2, status: 'active', cancelKind: null, usedAtStop: null };

/** A child of its own with a package of two held lessons: finished, unless `total` is higher. */
export async function heldPackage(tx: Tx, asked: PackageCase = {}): Promise<FinishedPackage> {
  const { price, ...rest } = { ...FINISHED, ...asked };
  const child = await childRow(tx);
  const sub = await packageRow(tx, { child, startsIn: -30, ...rest });
  await tx`update public.subscriptions set price = ${price} where id = ${sub}`;
  await lessonRun(tx, { child, from: -20, count: 2, status: 'completed' });
  return { child, sub };
}

/** What the job calls; it answers how many packages are new. */
export async function note(tx: Tx, on: boolean): Promise<number> {
  const [row] = await tx<{ n: number }[]>`select public.note_finished_packages(${on}) as n`;
  return row?.n ?? -1;
}

export async function noteOf(tx: Tx, sub: string): Promise<RenewalNote | null> {
  const [row] = await tx<RenewalNote[]>`select state, why, found_at::text as found
    from public.package_renewals where subscription_id = ${sub}`;
  return row ?? null;
}

/** An outcome is corrected: the held lessons of the child count again, or no longer. */
export const countLessons = (tx: Tx, o: { child: string; counted: boolean }) =>
  tx`update public.lesson_students set chargeable = ${o.counted} where student_id = ${o.child}`;

/** A row as the job or the switch left it, a day ago. */
export const closeAs = (tx: Tx, o: { sub: string; why: string }) =>
  tx`update public.package_renewals
        set state = 'closed', why = ${o.why}, found_at = now() - interval '1 day'
      where subscription_id = ${o.sub}`;
