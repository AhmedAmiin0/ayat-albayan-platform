import { describe, expect, it } from 'vitest';
import type { BalanceRow } from '@/modules/finance/subscriptions/money/balance.repo';
import { STUDENT_ID, subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { toStudentBalance, toSubscriptionView } from '@/modules/finance/subscriptions/subscriptions.mapper';
import type { SubRow } from '@/modules/finance/subscriptions/shared/subscriptions.repo';
import { familyTags, toThreadStudent, type PeopleStudentRow } from '@/modules/messaging/inbox/people/thread-people.mapper';

const STUDENT: PeopleStudentRow = {
  id: STUDENT_ID,
  code: 'AB-0183',
  name: 'سهيلة',
  status: 'active',
  teacher: { display_name_ar: 'أبرار' },
};

const unit = (input: {
  id: string;
  student?: string;
  used: number;
  total: number;
  last: boolean;
}): BalanceRow => ({
  subscription_id: input.id,
  student_id: input.student ?? STUDENT_ID,
  lessons_total: input.total,
  lessons_used: input.used,
  remaining: input.total - input.used,
  is_last: input.last,
  ended_at: null,
  projected_end_at: null,
});

/** The real S6 chain: rows + v_subscription_balance + payments → StudentBalanceView. */
function s6(subs: SubRow[], ctx: { balances: BalanceRow[]; paid: Record<string, number> }) {
  const maps = {
    balances: new Map(ctx.balances.map((b) => [b.subscription_id, b])),
    paid: new Map(Object.entries(ctx.paid)),
  };
  return toStudentBalance(
    STUDENT_ID,
    subs.map((s) => toSubscriptionView(s, maps)),
  );
}

const NO_REFUNDS: ReadonlyMap<string, number> = new Map();

describe('toThreadStudent (R-SUB-01): the chat’s student card', () => {
  it('no package yet → subscription null; a missing code reads as empty', () => {
    const v = toThreadStudent(
      { ...STUDENT, code: null, teacher: null },
      s6([], { balances: [], paid: {} }),
      NO_REFUNDS,
    );
    expect(v).toEqual({
      id: STUDENT_ID,
      name: 'سهيلة',
      code: '',
      teacher_name: null,
      status: 'active',
      subscription: null,
    });
  });

  it('early renewal: lessons across both packages (FIFO), money of the newest', () => {
    const old = subRow({ id: 'old', status: 'active' });
    const renewal = subRow({
      id: 'new',
      package: '8',
      lessons_total: 8,
      price: 290.5,
      starts_on: '2026-10-20',
    });
    const balances = [
      unit({ id: 'old', used: 2, total: 4, last: false }),
      unit({ id: 'new', used: 0, total: 8, last: true }),
    ];
    const v = toThreadStudent(
      STUDENT,
      s6([old, renewal], { balances, paid: { old: 145, new: 100.2 } }),
      NO_REFUNDS,
    );
    expect(v.teacher_name).toBe('أبرار');
    expect(v.subscription).toEqual({
      ...{ id: 'new', status: 'unpaid', package_size: '8', lessons_total: 12, lessons_used: 2, lessons_remaining: 10, open_packages: 2 },
      ...{ price: 290.5, currency: 'SAR', paid_amount: 100.2, due_amount: 190.3, refunded_amount: 0, renews_on: null, starts_on: '2026-10-20' },
    });
  });

  it('a cancelled newest package: the card is the running one, its lessons never counted (owner 2026-10-28)', () => {
    const old = subRow({ id: 'old', status: 'active' });
    const x = subRow({ id: 'x', status: 'cancelled', lessons_total: 8, starts_on: '2026-10-28' });
    const v = toThreadStudent(STUDENT, s6([old, x], { balances: [unit({ id: 'old', used: 1, total: 4, last: true })], paid: { old: 145 } }), NO_REFUNDS);
    expect(v.subscription).toMatchObject({ id: 'old', lessons_total: 4, lessons_used: 1, lessons_remaining: 3, due_amount: 0 });
  });

  it('paid in full or over → nothing due', () => {
    const v = toThreadStudent(STUDENT, s6([subRow({ status: 'active' })], { balances: [], paid: { [subRow().id]: 150 } }), NO_REFUNDS);
    expect([v.subscription?.due_amount, v.subscription?.lessons_remaining]).toEqual([0, 4]);
  });
});

describe('familyTags (H1 «مشترك» / «اشتراكه خلص» / «غير مدفوع»)', () => {
  const kid = (id: string, guardian_id: string, subscriptions: SubRow['status'][]) => ({
    id,
    guardian_id,
    subscriptions: subscriptions.map((status, i) => ({ id: `${id}-${i}`, status })),
  });

  it('follows each child’s newest package and units left, per family', () => {
    const students = [
      kid('s1', 'g1', ['unpaid']), // running, money owed
      kid('s2', 'g2', ['unpaid']), // used up: renewal due
      kid('s3', 'g3', []), // no package …
      kid('s4', 'g3', ['expired', 'active']), // … but a sibling's renewal runs
      kid('s5', 'g4', ['active', 'expired']), // newest is expired
      kid('s6', 'g5', ['trial']),
    ];
    const balances = [
      unit({ id: 's1-0', student: 's1', used: 1, total: 4, last: true }),
      unit({ id: 's2-0', student: 's2', used: 4, total: 4, last: true }),
      unit({ id: 's4-0', student: 's4', used: 4, total: 4, last: false }),
      unit({ id: 's4-1', student: 's4', used: 1, total: 8, last: true }),
      unit({ id: 's5-0', student: 's5', used: 4, total: 4, last: false }),
      unit({ id: 's5-1', student: 's5', used: 4, total: 4, last: true }),
      unit({ id: 's6-0', student: 's6', used: 0, total: 1, last: true }),
    ];
    expect(Object.fromEntries(familyTags(students, balances, 2))).toEqual({
      g1: { badge: 'subscribed', unpaid: true, ring: 'subscribed' },
      g2: { badge: 'expired', unpaid: false, ring: 'renewal' },
      g3: { badge: 'subscribed', unpaid: false, ring: 'subscribed' },
      g4: { badge: 'expired', unpaid: false, ring: 'renewal' },
      g5: { badge: 'none', unpaid: false, ring: null },
    });
    // s1 has 3 left: at a threshold of 3 the family needs renewal (renewal_due fires there).
    expect(familyTags(students, balances, 3).get('g1')?.ring).toBe('renewal');
  });
});
