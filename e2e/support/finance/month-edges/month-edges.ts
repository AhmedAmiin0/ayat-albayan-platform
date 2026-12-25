import type { Tx } from '../../core/rls';
import { assistant, one, pay, student, subscription } from '../../sales/assistant';
import type { Family, PaidPackage, PlanInput, PlanRow } from './month-edges.types';

// Rows and instants at the edges of a day or a month, for the functions that decide by a local
// calendar. Dates are fixed, never counted from today, so each case sits on the same edge forever.

export const RIYADH = 'Asia/Riyadh';
export const CAIRO = 'Africa/Cairo';
export const LONG_AGO = '2000-01-01T00:00:00Z';

/** The instant of a local wall clock such as `2026-02-01 00:00`. */
export async function clock(tx: Tx, local: string, tz: string): Promise<string> {
  const rows = await tx<{ at: Date }[]>`select
    (${local}::text::timestamp at time zone ${tz}::text) as at`;
  return one(rows).at.toISOString();
}

export async function assistantIn(
  tx: Tx,
  tz: string,
  terms?: Record<string, string | number | null>,
): Promise<string> {
  const id = await assistant(tx, `edges-${tz.replace('/', '-').toLowerCase()}`, terms);
  await tx`update public.profiles set tz = ${tz} where id = ${id}`;
  return id;
}

let families = 0;

/** A child of a new family, brought by nobody unless told. */
export function child(tx: Tx, { by, broughtAt = LONG_AGO }: Family = {}): Promise<string> {
  families += 1;
  const phone = `+96650013${String(families).padStart(4, '0')}`;
  return student(tx, by === undefined ? { phone } : { phone, broughtBy: by, broughtAt });
}

/** A package of `price`, paid in full at `at`. */
export async function paidAt(
  tx: Tx,
  { student: owner, price, at, currency = 'SAR' }: PaidPackage,
): Promise<string> {
  const sub = await subscription(tx, owner, { price, currency });
  await pay(tx, sub, { amount: price, at });
  return sub;
}

export async function planOf(tx: Tx, input: PlanInput): Promise<PlanRow[]> {
  const { assistant: by, sub, brought = LONG_AGO, kind = 'first' } = input;
  return [
    ...(await tx<PlanRow[]>`select subscription_id as subscription,
        commission_type::text as type, rate::float8 as rate, base_amount::float8 as base,
        base_currency as "baseCurrency", amount::float8 as amount, currency,
        share_percent::int as share
      from public.assistant_commission_plan(${by}, ${brought}, ${sub}, ${kind})`),
  ];
}
