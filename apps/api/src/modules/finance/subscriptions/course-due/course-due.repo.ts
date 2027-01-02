import type { CourseSubscription } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';
import { COURSE_DUE_LOOKBACK_MS, dueActivations, legacyStudents } from './course-due.rules';

/** A paid package with no weekly course, and whom it concerns. */
export interface UnbookedPackage {
  subscriptionId: string;
  studentId: string;
  student: string;
  /** The family's number (the web opens its chat), when known. */
  phone: string | null;
  /** Who sold it (subscriptions.created_by): the package's assistant. */
  soldBy: string | null;
  /** The plan: courseDaysPerWeek null = a custom count only an admin books (custom_count_admin). */
  package: CourseSubscription['package'];
  lessonsTotal: number;
}

/**
 * The package with its course rules (any status), its draft (days picked before the payment)
 * and the student's name and family number.
 */
const PACKAGE_SELECT =
  'id, student_id, created_by, package, lessons_total, rules:schedule_rules(id), draft:subscription_course_drafts(subscription_id), student:students(name, guardian:guardians(phone_e164))' as const;

interface PackageRow {
  id: string;
  student_id: string;
  created_by: string | null;
  package: CourseSubscription['package'];
  lessons_total: number;
  rules: { id: string }[];
  draft: { subscription_id: string } | null;
  student: { name: string; guardian: { phone_e164: string } | null } | null;
}

const toUnbooked = (r: PackageRow): UnbookedPackage => ({
  subscriptionId: r.id,
  studentId: r.student_id,
  student: r.student?.name ?? '',
  phone: r.student?.guardian?.phone_e164 ?? null,
  soldBy: r.created_by,
  package: r.package,
  lessonsTotal: r.lessons_total,
});

const unbooked = (rows: readonly PackageRow[]): UnbookedPackage[] =>
  rows.filter((r) => r.rules.length === 0).map(toUnbooked);

/** No draft either: a draft is booked on payment (or its clash alert says so). */
const undrafted = (rows: readonly PackageRow[]): PackageRow[] =>
  rows.filter((r) => r.draft === null);

/** Read-only: a package's course is any schedule_rules row with its subscription_id. */
@Injectable()
export class CourseDueRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * The package when it has no weekly course yet; null when booked, unknown, or its student is on
   * an imported weekly course still running (the wizard would answer course_exists).
   */
  async unbooked(subscriptionId: string, now = new Date()): Promise<UnbookedPackage | null> {
    const data = maybe(await this.db
      .from('subscriptions')
      .select(PACKAGE_SELECT)
      .eq('id', subscriptionId)
      .maybeSingle());
    const p = unbooked(undrafted(data ? [data] : []))[0];
    if (!p) return null;
    return (await this.legacy([p.studentId], now)).has(p.studentId) ? null : p;
  }

  /** The package and whom it concerns, booked or not (a draft's clash alert); null when unknown. */
  async package(subscriptionId: string): Promise<UnbookedPackage | null> {
    const data = maybe(await this.db
      .from('subscriptions')
      .select(PACKAGE_SELECT)
      .eq('id', subscriptionId)
      .maybeSingle());
    return data ? toUnbooked(data) : null;
  }

  /**
   * The ACTIVE packages that became active (audit_log status_change → active) in the last week
   * and at least 2 hours ago, with no course of their own, minus students on an imported weekly
   * course still running (legacyStudents).
   */
  async overdue(now: Date): Promise<UnbookedPackage[]> {
    const ids = dueActivations(await this.activations(now), now);
    if (ids.length === 0) return [];
    const { data, error } = await this.db
      .from('subscriptions')
      .select(PACKAGE_SELECT)
      .in('id', ids)
      .eq('status', 'active');
    if (error) throw pgError(error);
    const due = unbooked(data);
    const legacy = await this.legacy(due.map((p) => p.studentId), now);
    return due.filter((p) => !legacy.has(p.studentId));
  }

  private async activations(now: Date): Promise<{ entity_id: string; at: string }[]> {
    const { data, error } = await this.db
      .from('audit_log')
      .select('entity_id, at')
      .eq('entity', 'subscriptions')
      .eq('action', 'status_change')
      .eq('after->>status', 'active')
      .gte('at', new Date(now.getTime() - COURSE_DUE_LOOKBACK_MS).toISOString());
    if (error) throw pgError(error);
    return data;
  }

  /**
   * The students among `studentIds` with weekly lessons still running (or paused) that no package
   * of their own holds: an imported course, or another family's where their place uses the package
   * (R-SCH-13). A free place uses none, so the paid package still waits for its days.
   */
  private async legacy(studentIds: readonly string[], now: Date): Promise<Set<string>> {
    if (studentIds.length === 0) return new Set();
    const { data, error } = await this.db
      .from('schedule_rule_students')
      .select(
        'student_id, rule:schedule_rules!inner(starts_on, ends_on, package, status, sub:subscriptions(student_id))',
      )
      .eq('counted', true)
      .in('student_id', [...studentIds])
      .in('rule.status', ['active', 'paused']);
    if (error) throw pgError(error);
    const rules = data
      .filter(({ student_id, rule }) => rule.sub?.student_id !== student_id)
      .map(({ student_id, rule }) => ({ student_id, ...rule }));
    return legacyStudents(rules, now.toISOString().slice(0, 10));
  }
}
