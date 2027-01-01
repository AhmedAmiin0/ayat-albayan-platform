import type { Tx } from '../core/rls';
import { LONG_AGO, RIYADH } from '../finance/month-edges';
import { code } from '../sales/assistant';
import { startsOn } from './course-start-back';
import { childRow, packageRow } from './lesson-rows';

// move_course_start asked directly, for a package that begins in ten days.

/** One hour behind Riyadh, all year. */
export const BEHIND = 'Africa/Johannesburg';

interface Move {
  sub: string;
  to: string;
  from?: string;
  tz?: string;
}

export const move = (tx: Tx, { sub, to, from, tz = RIYADH }: Move) =>
  code(tx, async () => {
    const start = from ?? (await startsOn(tx, sub));
    const wanted = { subscription_id: sub, from: start, to, tz, cause: 'booking' };
    await tx`select public.move_course_start(${tx.json(wanted)}, null)`;
  });

/** A package that begins in 10 days and was written down long ago. */
export async function later(tx: Tx, tz = RIYADH) {
  const child = await childRow(tx, { tz });
  const sub = await packageRow(tx, { child, total: 8, startsIn: 10 });
  await tx`update public.subscriptions set created_at = ${LONG_AGO} where id = ${sub}`;
  return { child, sub };
}
