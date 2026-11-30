import {
  attendanceKind,
  attendanceTotals,
  type SalesPackageSummary,
  type SalesPartPaid,
  type ReportSummaryView,
  type SalesAttendanceDay,
  type SalesStudentDetails,
  type SalesStudentSchedule,
  type SalesStudentSubscription,
  type SalesTrialLesson,
} from '@ab/shared';
import { currentPackage, netPaid, partPaidOf as owedPartPaid } from '@ab/money';
import { type HistoryBundle, toSalesHistory } from '@/modules/sales/sales';
import type {
  AttendanceRow,
  DetailsStudentRow,
  PriceRow,
} from '@/modules/sales/sales-students/shared/sales-student.repo';

interface DetailsParts {
  student: DetailsStudentRow;
  history: HistoryBundle | null;
  lessons: readonly AttendanceRow[];
  reports: { items: ReportSummaryView[]; total: number };
  schedule: SalesStudentSchedule;
  /** Empty unless the viewer holds self.sales_money (part_paid). */
  prices?: readonly PriceRow[];
  trial: SalesTrialLesson[];
  /** Hers (the money actions); every student shows its subscriptions and reports. */
  mine: boolean;
  /** The current package, hers or not: already whitelisted (no price). */
  package?: SalesPackageSummary | null;
}

const iso = (at: string): string => new Date(at).toISOString();

/** Only when 0 < net paid < owed (the price, or a stopped course's stored decision). */
function partPaidOf(
  history: HistoryBundle,
  prices: readonly PriceRow[],
): Map<string, SalesPartPaid> {
  return new Map(
    prices.flatMap((p) => {
      const paid = netPaid(
        history.payments
          .filter((x) => x.subscription_id === p.id)
          .map((x) => ({ amount: x.amount, kind: x.kind })),
      );
      const part = owedPartPaid({ ...p, price: p.price, paid });
      return part ? [[p.id, { ...part, currency: p.currency }] as const] : [];
    }),
  );
}

const partOf = (
  money: ReadonlyMap<string, SalesPartPaid>,
  id: string,
): { part_paid?: SalesPartPaid } => {
  const part = money.get(id);
  return part ? { part_paid: part } : {};
};

/** The history's subscriptions without their payments and audit trail, newest first. */
function subscriptionsOf(
  history: HistoryBundle | null,
  prices: readonly PriceRow[],
): SalesStudentSubscription[] {
  if (!history) return [];
  const money = partPaidOf(history, prices);
  return toSalesHistory('', history)
    .subscriptions.map((s) => ({
      ...partOf(money, s.id),
      id: s.id,
      package: s.package,
      status: s.status,
      starts_on: s.starts_on,
      renews_on: s.renews_on,
      ended_at: s.ended_at,
      created_at: s.created_at,
      lessons_total: s.lessons_total,
      lessons_used_before: s.lessons_used_before ?? 0,
      lessons_used: s.lessons_used,
      lessons_remaining: s.lessons_remaining,
    }))
    .reverse();
}

/**
 * The student's own attendance per lesson, newest first; a moved lesson is left out (its new one
 * counts).
 */
function attendanceDays(
  studentId: string,
  lessons: readonly AttendanceRow[],
): SalesAttendanceDay[] {
  return lessons.flatMap((l) => {
    const own = l.lesson_students.find((s) => s.student_id === studentId);
    const kind = attendanceKind(l.status, own?.attendance ?? null);
    return kind ? [{ lesson_id: l.id, starts_at: iso(l.starts_at), kind }] : [];
  });
}

const studentOf = (s: DetailsParts['student']): SalesStudentDetails['student'] => ({
  id: s.id,
  code: s.code ?? '',
  name: s.name,
  status: s.status,
  program: s.program,
  teacher_name: s.teacher?.display_name_ar ?? null,
  guardian_phone: s.guardian?.phone_e164 || null,
});

/** docs/16 row 36: no payment, note or meeting link; a price only as part_paid. */
export function toStudentDetails(p: DetailsParts): SalesStudentDetails {
  const subscriptions = subscriptionsOf(p.history, p.prices ?? []);
  const reports = p.reports;
  const current = currentPackage(subscriptions); // never a cancelled one (owner 2026-10-28)
  const items = attendanceDays(p.student.id, p.lessons);
  return {
    mine: p.mine,
    student: studentOf(p.student),
    subscriptions,
    current_id: current?.id ?? null,
    attendance: { items, totals: attendanceTotals(items) },
    reports,
    schedule: p.schedule,
    trial: p.trial,
    package: p.package ?? null,
  };
}
