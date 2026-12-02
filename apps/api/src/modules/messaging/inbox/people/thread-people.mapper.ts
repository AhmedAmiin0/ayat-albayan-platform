import {
  familyRing,
  familyUnpaid,
  subscriptionBadge,
  type BadgeStudent,
  type FamilyRing,
  type SubscriptionBadge,
  type ThreadStudentView,
  type ThreadSubscriptionView,
} from '@ab/shared';
import type { StudentStatus, SubscriptionStatus } from '@ab/catalog';
import {
  dueOf,
  livePackages,
  studentRemaining,
  type BalanceView,
  type StudentBalanceView,
} from '@ab/money';
import type { BalanceRow } from '@/modules/finance/subscriptions/money/balance.repo';

export interface PeopleStudentRow {
  id: string;
  code: string | null;
  name: string;
  status: StudentStatus;
  teacher: { display_name_ar: string } | null;
}

/** The newest package with the BalanceCard numbers: lessons across every live package (never a cancelled one), money of this one. */
function subscriptionOf(
  { current, packages, remaining }: StudentBalanceView,
  refunded: ReadonlyMap<string, number>,
): ThreadSubscriptionView | null {
  if (!current) return null;
  const live = livePackages(packages);
  const sum = (pick: (b: BalanceView) => number) => live.reduce((n, p) => n + pick(p.balance), 0);
  return {
    id: current.id,
    status: current.status,
    package_size: current.package,
    lessons_total: sum((b) => b.lessons_total),
    lessons_used: sum((b) => b.lessons_used),
    lessons_remaining: remaining,
    open_packages: live.filter((p) => p.balance.remaining > 0).length,
    price: current.price,
    currency: current.currency,
    paid_amount: current.paid,
    due_amount: dueOf(current, current.paid),
    refunded_amount: refunded.get(current.id) ?? 0,
    renews_on: current.renews_on,
    starts_on: current.starts_on,
  };
}

/**
 * A guardian's student + GET /students/:id/balance (S6) + refunds per package → the chat's
 * student card.
 */
export function toThreadStudent(
  row: PeopleStudentRow,
  balance: StudentBalanceView,
  refunded: ReadonlyMap<string, number>,
): ThreadStudentView {
  return {
    id: row.id,
    name: row.name,
    code: row.code ?? '',
    teacher_name: row.teacher?.display_name_ar ?? null,
    status: row.status,
    subscription: subscriptionOf(balance, refunded),
  };
}

interface BadgeStudentRow {
  id: string;
  guardian_id: string;
  subscriptions: { id: string; status: SubscriptionStatus }[];
}

/** Absent ring means none. */
export type FamilyTag = { badge: SubscriptionBadge; unpaid: boolean; ring?: FamilyRing | null };

/**
 * The chat's people → the same tags the list computes (subscriptionBadge, familyUnpaid, familyRing
 * at `threshold` = settings.renewal_alert_remaining).
 */
export const familyTag = (kids: readonly BadgeStudent[], threshold: number): FamilyTag => ({
  badge: subscriptionBadge(kids),
  unpaid: familyUnpaid(kids),
  ring: familyRing(kids, threshold),
});

/**
 * H1 tags per guardian, the same rule as the chat's people: each child's newest package (is_last)
 * and units left (studentRemaining).
 */
export function familyTags(
  students: readonly BadgeStudentRow[],
  balances: readonly BalanceRow[],
  threshold: number,
): Map<string, FamilyTag> {
  const families = new Map<string, BadgeStudent[]>();
  for (const s of students) {
    const own = balances.filter((b) => b.student_id === s.id);
    const newestId = own.find((b) => b.is_last)?.subscription_id;
    const newest = s.subscriptions.find((x) => x.id === newestId);
    const kid = {
      subscription: newest
        ? { status: newest.status, lessons_remaining: studentRemaining(own) }
        : null,
    };
    families.set(s.guardian_id, [...(families.get(s.guardian_id) ?? []), kid]);
  }
  return new Map([...families].map(([id, kids]) => [id, familyTag(kids, threshold)]));
}
