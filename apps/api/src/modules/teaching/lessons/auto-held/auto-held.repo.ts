import { AUTO_OUTCOME_REASONS, OPEN_LESSON_STATUSES } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { RULE_MARK } from '@/common/db/on-package';
import { readAll, readChunked, readChunkedAll } from '@/common/db/read-all';
import { pgError } from '@/common/db/errors';
import { FAMILY_LESSON_KEYS, FAMILY_LINK_KEY } from '@/common/rules/family-lesson-keys';
import type { OpenEndedLesson, PackageRow } from './auto-held.plan';
import type { VisitRow } from './seat';

const DAY_MS = 86_400_000;
/** A family reminder the platform got out (sent, delivered or read). */
const REMINDER_OUT = ['sent', 'delivered', 'read'] as const;
const sinceSchema = z.iso.datetime({ offset: true });
const OPEN_SELECT =
  `id, status, ends_at, time_edited_at, ${RULE_MARK}, lesson_students(student_id, counted, attendance, student:students(tz), report:lesson_reports(status))` as const;
const VISIT_SELECT =
  'lesson_id, role, entered_at, left_at, link:lesson_join_links(student_id, sent_for_student_id)';

const beforeStart = (at: string | null, lesson: { starts_at: string } | null): boolean =>
  at !== null && lesson !== null && Date.parse(at) < Date.parse(lesson.starts_at);

/** Reads of the auto-held job and of its correction (service role; the routes guard). */
@Injectable()
export class AutoHeldRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Scheduled / confirmed lessons that ended in [from, until], oldest end first. */
  openEnded(w: { from: Date; until: Date }): Promise<OpenEndedLesson[]> {
    return readAll((from, to) =>
      this.db
        .from('lessons')
        .select(OPEN_SELECT)
        .in('status', [...OPEN_LESSON_STATUSES])
        // starts_at is indexed (ends_at is not): no lesson runs longer than a day.
        .gte('starts_at', new Date(w.from.getTime() - DAY_MS).toISOString())
        .lte('starts_at', w.until.toISOString())
        .gte('ends_at', w.from.toISOString())
        .lte('ends_at', w.until.toISOString())
        .order('ends_at')
        .order('id')
        .range(from, to),
    );
  }

  /** Every package of these students (the plan keeps the current one). */
  packages(studentIds: readonly string[]): Promise<PackageRow[]> {
    return readChunked(studentIds, (chunk) =>
      this.db.from('subscriptions').select('student_id, starts_on, status, cancel_kind').in('student_id', chunk),
    );
  }

  /** Everybody who was let into the rooms of these lessons. */
  seatVisits(lessonIds: readonly string[]): Promise<VisitRow[]> {
    return readChunkedAll(lessonIds, (chunk, from, to) =>
      this.db
        .from('classroom_participants')
        .select(VISIT_SELECT)
        .in('lesson_id', chunk)
        .order('lesson_id')
        .order('id')
        .range(from, to),
    );
  }

  /** lesson_outcomes_since() (migration 1000): the job never settles a lesson that ended before. */
  async outcomesSince(): Promise<Date> {
    const { data, error } = await this.db.rpc('lesson_outcomes_since');
    if (error) throw pgError(error);
    return new Date(sinceSchema.parse(data));
  }

  /**
   * Lesson id → when the latest of its FAMILY_LESSON_KEYS messages that went out was made. A link
   * counts only when nobody came (`visited`) and it reached the phone before the start.
   */
  async reminded(
    lessonIds: readonly string[],
    visited: ReadonlySet<string>,
  ): Promise<Map<string, number>> {
    const rows = await readChunked(lessonIds, (chunk) =>
      this.db
        .from('messages')
        .select('lesson_id, created_at, template_key, sent_at, delivered_at, lessons(starts_at)')
        .in('lesson_id', chunk)
        .eq('direction', 'outbound')
        .not('guardian_id', 'is', null)
        .in('template_key', [...FAMILY_LESSON_KEYS])
        .in('status', [...REMINDER_OUT]),
    );
    const counts = (id: string, m: (typeof rows)[number]): boolean =>
      m.template_key !== FAMILY_LINK_KEY ||
      (!visited.has(id) && beforeStart(m.delivered_at ?? m.sent_at, m.lessons));
    const latest = new Map<string, number>();
    for (const row of rows) {
      const { lesson_id: id, created_at } = row;
      if (id === null || !counts(id, row)) continue;
      latest.set(id, Math.max(latest.get(id) ?? 0, Date.parse(created_at)));
    }
    return latest;
  }

  /** Of these lessons, the ids the job settled (an audit after.reason auto_held | auto_no_show). */
  async autoHeld(lessonIds: readonly string[]): Promise<Set<string>> {
    const rows = await readChunked(lessonIds, (chunk) =>
      this.db
        .from('audit_log')
        .select('entity_id')
        .eq('entity', 'lessons')
        .in('entity_id', chunk)
        .in('after->>reason', [...AUTO_OUTCOME_REASONS]),
    );
    return new Set(rows.map((r) => r.entity_id));
  }

  /** Of these lessons, the ids with a submitted lesson report. */
  async reported(lessonIds: readonly string[]): Promise<Set<string>> {
    const rows = await readChunked(lessonIds, (chunk) =>
      this.db
        .from('lesson_reports')
        .select('lesson_id')
        .in('lesson_id', chunk)
        .eq('status', 'submitted'),
    );
    return new Set(rows.map((r) => r.lesson_id));
  }

  /** Completed lessons the job closed and no report has spoken for since; they may be corrected. */
  async correctable(lessonIds: readonly string[]): Promise<Set<string>> {
    if (lessonIds.length === 0) return new Set();
    const [held, reported] = await Promise.all([
      this.autoHeld(lessonIds),
      this.reported(lessonIds),
    ]);
    return new Set([...held].filter((id) => !reported.has(id)));
  }

  /** The lesson's teacher earning has money paid out on it (a per-session payment). */
  async paid(lessonId: string): Promise<boolean> {
    const { data, error } = await this.db
      .from('teacher_session_earnings')
      .select('paid_amount')
      .eq('lesson_id', lessonId)
      .gt('paid_amount', 0)
      .limit(1);
    if (error) throw pgError(error);
    return data.length > 0;
  }
}
