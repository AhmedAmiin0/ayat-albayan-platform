import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { countsOnPackage, type BusyLesson, type UtcWindow } from '@ab/schedule';
import { readAll } from '@/common/db/read-all';
import {
  generatedKey,
  projectRules,
  projectTeachers,
  type Projected,
  type ProjectedRule,
} from './rule-projection';

export type ProjectionQuery = {
  teacherId: string;
  studentIds: readonly string[];
  span: UtcWindow;
  /** Rules that must not count (the rule being moved or topped up). */
  excludeRuleIds: readonly string[];
  /**
   * Only the group courses: their rule holds its hours before its lessons are written, also inside
   * the horizon (unwritten_rule_clash refuses them). Such a rule names no child.
   */
  seatsOnly?: boolean;
};

const DAY_MS = 86_400_000;
const utcDay = (t: number): string => new Date(t).toISOString().slice(0, 10);
const RULE_COLUMNS =
  'id, teacher_id, byday, start_time_local, duration_min, tz, starts_on, ends_on, counted_on, schedule_rule_students(student_id), written:lessons!lessons_rule_id_fkey(id)' as const;

/** A group's lessons are written all at once: from then on they alone say which hours are taken. */
const stillHolds = (r: { counted_on: string; written: readonly object[] }): boolean =>
  countsOnPackage(r) || r.written.length === 0;

type RuleRow = Omit<ProjectedRule, 'student_ids'> & {
  schedule_rule_students: { student_id: string }[];
};
const projected = ({ schedule_rule_students: students, ...rule }: RuleRow): ProjectedRule => ({
  ...rule,
  student_ids: students.map((s) => s.student_id),
});

interface HeldRow {
  rule_id: string | null;
  local_date: string | null;
}
const heldKeys = (rows: readonly HeldRow[]): Set<string> =>
  new Set(
    rows.flatMap((r) =>
      r.rule_id && r.local_date ? [generatedKey(r.rule_id, r.local_date)] : [],
    ),
  );

/** Loads the active rules of a teacher and of some students, and projects them (rule-projection). */
@Injectable()
export class RuleProjectionRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async busy(q: ProjectionQuery, now = new Date()): Promise<Projected> {
    const skip = new Set(q.excludeRuleIds);
    const rules = (await this.rules(q)).filter((r) => !skip.has(r.id));
    if (rules.length === 0) return { teacher: [], students: [] };
    const generated = await this.generated(rules.map((r) => r.id), q.span);
    return projectRules({ rules, generated, span: q.span, teacherId: q.teacherId, studentIds: q.studentIds, now });
  }

  /** What each teacher's own rules will still make in the span: two reads, not two a teacher. */
  async everyTeacher(span: UtcWindow, now = new Date()): Promise<Map<string, BusyLesson[]>> {
    const rules = await readAll((from, to) => this.activeRules().order('id').range(from, to));
    if (rules.length === 0) return new Map();
    const held = await readAll((from, to) =>
      this.heldRows(span).not('rule_id', 'is', null).order('id').range(from, to),
    );
    const holding = rules.filter(stillHolds).map(projected);
    return projectTeachers({ rules: holding, generated: heldKeys(held), span, now });
  }

  private activeRules() {
    return this.db
      .from('schedule_rules')
      .select(RULE_COLUMNS)
      .eq('status', 'active')
      .is('written.rescheduled_from_id', null)
      .limit(1, { referencedTable: 'written' });
  }

  private async rules(q: ProjectionQuery): Promise<ProjectedRule[]> {
    const ids = q.seatsOnly ? [] : await this.studentRuleIds(q.studentIds);
    const owner = ids.length > 0 ? `teacher_id.eq.${q.teacherId},id.in.(${ids.join(',')})` : `teacher_id.eq.${q.teacherId}`;
    const active = this.activeRules().or(owner);
    const { data, error } = await (q.seatsOnly ? active.neq('counted_on', 'package') : active);
    if (error) throw pgError(error);
    return data.filter(stillHolds).map(projected);
  }

  private async studentRuleIds(studentIds: readonly string[]): Promise<string[]> {
    if (studentIds.length === 0) return [];
    const { data, error } = await this.db
      .from('schedule_rule_students')
      .select('rule_id')
      .in('student_id', [...studentIds]);
    if (error) throw pgError(error);
    return [...new Set(data.map((r) => r.rule_id))];
  }

  /**
   * Dates the rules already hold (generated rows of any status), ±2 days around the span. Keyed on
   * local_date, not starts_at: a lesson edited in place (R-SCH-11) keeps holding its original date
   * (migration 174), so that date is neither regenerated nor projected as busy.
   */
  private async generated(ruleIds: readonly string[], span: UtcWindow): Promise<Set<string>> {
    const rows = await readAll((from, to) =>
      this.heldRows(span).in('rule_id', [...ruleIds]).order('id').range(from, to),
    );
    return heldKeys(rows);
  }

  private heldRows(span: UtcWindow) {
    return this.db
      .from('lessons')
      .select('id, rule_id, local_date')
      .is('rescheduled_from_id', null)
      .gte('local_date', utcDay(span.from.getTime() - 2 * DAY_MS))
      .lte('local_date', utcDay(span.to.getTime() + 2 * DAY_MS));
  }
}
