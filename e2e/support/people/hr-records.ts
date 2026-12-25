import type { Tx } from '../core/rls';
import { staffUser } from '../messaging/crm';

// The functions of the staff records as the API calls them (docs/81-hr-plan.md), for the
// hr-staff-*.sql.spec.ts specs. Every person is invented.

const RIYADH = 'Asia/Riyadh';

/** As the API's service role, then back to the owner role. */
export async function asApi<T>(tx: Tx, query: () => Promise<T>): Promise<T> {
  await tx`set local role service_role`;
  const result = await query();
  await tx`reset role`;
  return result;
}

/** A login of a test account: the staff file never lists one. */
export const testLogin = async (tx: Tx, tag: string): Promise<string> => {
  const login = await staffUser(tx, { tag, role: 'teacher' });
  await tx`update public.profiles set is_test = true where id = ${login}`;
  return login;
};

interface StaffPageAsk {
  /** The database holds other specs' people too: only these are listed. */
  ids: readonly string[];
  now: string;
  leader?: string;
  search?: string;
  digits?: string;
  department?: string;
  noDepartment?: boolean;
  state?: 'working' | 'away' | 'left';
  after?: { name: string; id: string };
  limit?: number;
}

interface StaffPageRow {
  id: string;
  name: string;
  name_key: string;
  role: string | null;
  leader: string | null;
  contract: string | null;
  paid_by: string | null;
  away: boolean;
}

export function staffPage(tx: Tx, ask: StaffPageAsk): Promise<StaffPageRow[]> {
  const { ids, ...rest } = ask;
  const args = tx.json({ limit: 50, state: 'working', noDepartment: false, ...rest });
  return asApi(
    tx,
    () => tx<StaffPageRow[]>`with q as (select ${args}::jsonb as j)
    select p.member_id as id, p.name, p.name_key, p.role::text as role, p.leader_id as leader,
      p.contract_kind as contract, p.paid_by, p.away_today as away
    from q, public.staff_page((q.j ->> 'leader')::uuid, q.j ->> 'search', q.j ->> 'digits',
      (q.j ->> 'department')::uuid, (q.j ->> 'noDepartment')::boolean, q.j ->> 'state',
      ${tx.array([...ids])}::uuid[], (q.j ->> 'now')::timestamptz, ${RIYADH},
      q.j #>> '{after,name}', (q.j #>> '{after,id}')::uuid, (q.j ->> 'limit')::int) p`,
  );
}

/** The listed people by the name each was given, in the page's order. */
export const namesOf = async (tx: Tx, ask: StaffPageAsk): Promise<string[]> =>
  (await staffPage(tx, ask)).map((row) => row.name);

interface NewContract {
  member: string;
  from: string;
  until?: string;
  paidBy?: 'lesson' | 'month';
}

export async function contract(tx: Tx, input: NewContract): Promise<string> {
  const kind = input.until === undefined ? 'open' : 'fixed';
  const [row] = await tx<{ id: string }[]>`insert into public.staff_contracts
      (member_id, kind, paid_by, from_day, until_day)
    values (${input.member}, ${kind}, ${input.paidBy ?? null}, ${input.from},
      ${input.until ?? null}) returning id`;
  if (!row) throw new Error('contract not written');
  return row.id;
}

export const timeOff = (tx: Tx, input: { teacher: string; from: string; to: string }) =>
  tx`insert into public.teacher_time_off (teacher_id, starts_at, ends_at)
    values (${input.teacher}, ${input.from}, ${input.to})`;

export const endedOn = (tx: Tx, input: { member: string; day: string }) =>
  tx`update public.staff_members set ended_on = ${input.day}, end_kind = 'resigned'
    where id = ${input.member}`;
