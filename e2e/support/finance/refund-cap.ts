import type { Sql } from 'postgres';
import type { Tx } from '../core/rls';
import { one, pay } from '../sales/assistant';
import { dropRace, raceCourse } from '../teaching/course-start-back';

// Helpers of e2e/tests/finance/refund-cap.sql.spec.ts (migration 20261229000510).

type PaidPackage = Awaited<ReturnType<typeof raceCourse>>;

/** A committed package of 200 SAR, paid in full; removed by dropPaid. */
export async function paidPackage(sql: Sql): Promise<PaidPackage> {
  const c = await raceCourse(sql);
  await sql.begin((tx) => pay(tx, c.sub, 200));
  return c;
}

/** A refund as the API inserts it: with the id its form sends on every try. */
export async function refund(
  tx: Tx,
  sub: string,
  form: { amount: number; request: string },
): Promise<void> {
  await tx`insert into public.payments
      (subscription_id, amount, currency, method, paid_at, kind, client_request_id)
    values (${sub}, ${form.amount}, 'SAR', 'bank', now(), 'refund', ${form.request})`;
}

export async function refunded(sql: Sql, sub: string): Promise<number> {
  return one(
    await sql<{ n: number }[]>`select coalesce(sum(amount), 0)::float as n
    from public.payments where subscription_id = ${sub} and kind = 'refund'`,
  ).n;
}

export async function dropPaid(sql: Sql, c: PaidPackage): Promise<void> {
  await sql`delete from public.payments where subscription_id = ${c.sub}`;
  await dropRace(sql, c);
}
