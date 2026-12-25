import type { BusyLesson, StudentBusyLesson } from '@ab/schedule';
import { localDateOf, ruleOccurrences, type OccurrenceTiming, type UtcWindow } from '@ab/schedule';
/** An active rule with its students (what projection needs from schedule_rules). */
export type ProjectedRule = OccurrenceTiming & {
  id: string;
  teacher_id: string;
  student_ids: readonly string[];
};

export type ProjectionInput = {
  rules: readonly ProjectedRule[];
  /** `${rule_id}:${local_date}` of every generated row of those rules (any status). */
  generated: ReadonlySet<string>;
  span: UtcWindow;
  teacherId: string;
  studentIds: readonly string[];
  /** Occurrences before this are history, not busy (a rule booked mid-day skips its past slot). */
  now: Date;
};
export type Projected = { teacher: BusyLesson[]; students: StudentBusyLesson[] };

/** Longest lesson: an occurrence that starts this long before the span can still overlap it. */
const LOOKBACK_MS = 3 * 60 * 60_000;

export const generatedKey = (ruleId: string, localDate: string): string => `${ruleId}:${localDate}`;

/**
 * Occurrences a rule will produce but the daily job hasn't generated yet (beyond the horizon, or
 * the rest of a rule booked today) count as busy too (R-SCH-04, issue B3): a DST change or a moved
 * lesson can land on them. A date the rule already holds (lesson, cancelled or moved) is skipped,
 * exactly like the generator skips it. `id` is the rule's id: there is no lesson row yet.
 */
export function projectRules(input: ProjectionInput): Projected {
  const pending = pendingIn(input);
  const wanted = new Set(input.studentIds);
  const teacher = pending.filter((p) => p.rule.teacher_id === input.teacherId).map((p) => p.busy);
  const students = pending.flatMap(({ rule, busy }) =>
    rule.student_ids.filter((s) => wanted.has(s)).map((s) => ({ ...busy, student_id: s })),
  );
  return { teacher, students };
}

/** The same for every teacher at once: each one's own pending hours, in no order between rules. */
export function projectTeachers(input: PendingInput): Map<string, BusyLesson[]> {
  const byTeacher = new Map<string, BusyLesson[]>();
  for (const { rule, busy } of pendingIn(input)) {
    byTeacher.set(rule.teacher_id, [...(byTeacher.get(rule.teacher_id) ?? []), busy]);
  }
  return byTeacher;
}

type PendingInput = Omit<ProjectionInput, 'teacherId' | 'studentIds'>;

interface Pending {
  rule: ProjectedRule;
  busy: BusyLesson;
}

interface PendingCtx {
  input: PendingInput;
  window: UtcWindow;
}

function pendingIn(input: PendingInput): Pending[] {
  const window = {
    from: new Date(Math.max(input.span.from.getTime() - LOOKBACK_MS, input.now.getTime())),
    to: input.span.to,
  };
  return input.rules.flatMap((rule) => pendingOf(rule, { input, window }));
}

/** The rule's occurrences in the window that no generated row holds yet, in time order. */
function pendingOf(rule: ProjectedRule, ctx: PendingCtx): Pending[] {
  const held = (o: { starts_at: Date }): boolean =>
    ctx.input.generated.has(generatedKey(rule.id, localDateOf(o.starts_at, rule.tz)));
  return ruleOccurrences(rule, ctx.window)
    .filter((o) => !held(o))
    .map((o) => ({ rule, busy: { id: rule.id, ...o } }));
}
