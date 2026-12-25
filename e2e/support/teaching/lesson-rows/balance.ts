import type { Tx } from '../../core/rls';
import { lessonRow, teacherRow } from './lesson-rows';
import type { Balance } from './balance.types';
import { moment } from './moments';

/** A package as v_subscription_balance answers it. */
export async function packageBalance(tx: Tx, id: string): Promise<Balance | undefined> {
  const [row] = await tx<Balance[]>`select lessons_used::int as used, remaining::int as remaining,
      is_last as last, ended_at::text as ended, projected_end_at::text as projected
    from public.v_subscription_balance where subscription_id = ${id}`;
  return row;
}

/** Gives the child a lesson every second day, the first `from` days away; their starts. */
export async function lessonRun(
  tx: Tx,
  o: { child: string; from: number; count: number; status: string },
): Promise<string[]> {
  const teacher = await teacherRow(tx);
  const starts: string[] = [];
  for (let i = 0; i < o.count; i += 1) {
    const at = await moment(tx, `${String(o.from + i * 2)} days`);
    await lessonRow(tx, { teacher, at, status: o.status, children: [o.child] });
    starts.push(at);
  }
  return starts;
}

/** Every status a package can have but `cancelled`, which takes it out of the count. */
export async function openPackageStatuses(tx: Tx): Promise<string[]> {
  const rows = await tx<{ status: string }[]>`select s::text as status
    from unnest(enum_range(null::public.subscription_status)) s where s <> 'cancelled'`;
  return rows.map((r) => r.status);
}
