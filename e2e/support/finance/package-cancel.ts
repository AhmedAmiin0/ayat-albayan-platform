import { randomUUID } from 'node:crypto';
import { dbError } from '../core/db-error';
import type { Tx } from '../core/rls';
import { assistant, one, student, subscription } from '../sales/assistant';
import { lesson, rule, teacher } from '../teaching/course-stop';

// Package cancel specs (migration 20261129000100): the package AB-1092 had, an unpaid 8-lesson one.

interface Booked {
  actor: string;
  student: string;
  sub: string;
  rule: string;
  lessons: string[];
}

/** An unpaid package with a weekly rule of its own and `days` booked lessons (UTC offsets). */
export async function booked(
  tx: Tx,
  input: { phone: string; days: readonly number[] },
): Promise<Booked> {
  const actor = await assistant(tx, `cancel-${input.phone.slice(-4)}`);
  const s = await student(tx, { phone: input.phone });
  const sub = await subscription(tx, s, { price: 145 });
  const r = await rule(tx, {
    teacher: await teacher(tx),
    students: [s],
    from: 1,
    subscriptionId: sub,
  });
  const lessons: string[] = [];
  for (const days of input.days) lessons.push(await lesson(tx, { rule: r, days }));
  return { actor, student: s, sub, rule: r, lessons };
}

/** cancel_unused_package as the API calls it. */
export async function cancelUnused(
  tx: Tx,
  b: Booked,
): Promise<{ cancelled_lessons: string[]; ended_rules: string[] }> {
  const p = { subscription_id: b.sub, actor: b.actor, reason: 'باقة خاطئة', request: randomUUID() };
  const rows = await tx<{ r: { cancelled_lessons: string[]; ended_rules: string[] } }[]>`
    select public.cancel_unused_package(${tx.json(p)}) as r`;
  return one(rows).r;
}

/** What a cancel changes, as one comparable row. */
export const stateOf = async (tx: Tx, b: Booked) =>
  one(
    await tx<
      { sub: string; rule: string; open: number; cancelled: number; student: string }[]
    >`select
    (select status::text from public.subscriptions where id = ${b.sub}) as sub,
    (select status::text from public.schedule_rules where id = ${b.rule}) as rule,
    (select count(*)::int from public.lessons where rule_id = ${b.rule} and status = 'scheduled') as open,
    (select count(*)::int from public.lessons where rule_id = ${b.rule}
       and status = 'cancelled_by_admin') as cancelled,
    (select status::text from public.students where id = ${b.student}) as student`,
  );

/**
 * What cancel_unused_package answers a refusal with: the function's own P0001 text, or the guard
 * trigger's «has_payments: subscription …» (SQLSTATE 23514); 'ok' when it cancelled.
 */
export async function refusal(tx: Tx, b: Booked): Promise<string> {
  const failed = await tx
    .savepoint(() => cancelUnused(tx, b))
    .then(
      () => null,
      (e: unknown) => dbError(e),
    );
  if (!failed) return 'ok';
  return (failed.message ?? failed.code ?? 'unknown').split(':')[0] ?? 'unknown';
}
