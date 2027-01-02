import type { LessonStatus } from '@ab/catalog';
import {
  lessonAcademyDefault, meetingModeOf, OPEN_LESSON_STATUSES, usesPlatform,
  type AcademyMeetingSwitches,
} from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { readAll } from '@/common/db/read-all';
import type { SortSpec } from '@/common/db/list-sort';
import { readPage, toPage } from '@/common/db/page';
import type { PageQuery } from '@/common/http/http';
import { maybe, pgError, rows } from '@/common/db/errors';
import type { Contact } from './status/confirmation-messages';
import { TOLD_MARK, wholeOpen } from './status/told-children';
import { LESSON_SELECT, type LessonRow } from './store/lesson-row';
import { LessonsSettings } from './lessons.settings';
import type { Page } from '@ab/core';

export type LessonWindow = { from: Date; to: Date; teacherId?: string };
type OpenLesson = { id: string; status: LessonStatus; starts_at: string };
/** `${lesson_id}:${student_id}` → lesson number (v_lesson_sequence). */
export type SeqMap = ReadonlyMap<string, number>;
const SEQ_CHUNK = 100;

const STUDENT_LESSON_ORDER: SortSpec<never> = {
  columns: {},
  fallback: [{ column: 'starts_at', ascending: false }],
};

/** Lessons starting in [from, to), every status, by start then id, read whole past max_rows. */
export function readWindow<S extends string>(db: Db, select: S, w: LessonWindow) {
  return readAll((from, to) => {
    let q = db
      .from('lessons')
      .select(select)
      .gte('starts_at', w.from.toISOString())
      .lt('starts_at', w.to.toISOString());
    if (w.teacherId) q = q.eq('teacher_id', w.teacherId);
    return q.order('starts_at').order('id').range(from, to);
  });
}

/** Reads of lessons for the views and the write services (service role — callers guard). */
@Injectable()
export class LessonsRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly settings: LessonsSettings,
  ) {}

  async get(id: string): Promise<LessonRow | null> {
    const data = maybe(await this.db.from('lessons').select(LESSON_SELECT).eq('id', id).maybeSingle());
    return data;
  }

  /** By starts_at; ids are few (one action's lessons). */
  async byIds(ids: readonly string[]): Promise<LessonRow[]> {
    if (ids.length === 0) return [];
    const byId = this.db.from('lessons').select(LESSON_SELECT).in('id', [...ids]);
    return rows(await byId.order('starts_at').order('id'));
  }

  /** starts_at ∈ [from, to), every status, by starts_at (docs/10 routes 1, 2, 4). */
  window(w: LessonWindow): Promise<LessonRow[]> {
    return readWindow(this.db, LESSON_SELECT, w);
  }

  /** One student's lessons, newest first (route 5); the rows are re-read whole, in page order. */
  async studentPage(studentId: string, input: PageQuery): Promise<Page<LessonRow>> {
    const read = () =>
      this.db
        .from('lessons')
        .select('id, lesson_students!inner(student_id)', { count: 'exact' })
        .eq('lesson_students.student_id', studentId);
    const { rows: ids, total } = await readPage(read, input, STUDENT_LESSON_ORDER);
    const order = new Map(ids.map((r, i) => [r.id, i]));
    const lessons = await this.byIds(ids.map((r) => r.id));
    lessons.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return toPage(lessons, total, input);
  }

  /** true: this teacher's lesson of this rule package is in our classroom (plain confirmation). */
  async meetingLinkAuto(opts: { teacherId: string; pkg?: string | null }): Promise<boolean> {
    const [academy, { data, error }] = await Promise.all([
      this.academy(),
      this.db.from('teachers').select('meeting_mode').eq('id', opts.teacherId).maybeSingle(),
    ]);
    if (error) throw pgError(error);
    return usesPlatform(meetingModeOf(data?.meeting_mode), lessonAcademyDefault(opts.pkg, academy));
  }

  /** The academy defaults of a teacher whose meeting_mode is null, trials apart. */
  async academy(): Promise<AcademyMeetingSwitches> {
    const { meeting_link_auto, trial_lessons_platform } = await this.settings.read();
    return { meeting_link_auto, trial_lessons_platform };
  }

  /** settings.report_teacher_edit_minutes: the lesson's report state (docs/46 B7). */
  async reportMinutes(): Promise<number> {
    return (await this.settings.read()).report_teacher_edit_minutes;
  }
  /** Each student's name + guardian, for the queued confirmation (docs/10 §5.11). */
  async contacts(studentIds: readonly string[]): Promise<Contact[]> {
    if (studentIds.length === 0) return [];
    const { data, error } = await this.db
      .from('students')
      .select('id, name, guardian:guardians(id, phone_e164, tz)')
      .in('id', [...studentIds]);
    if (error) throw pgError(error);
    return data;
  }

  async studentExists(id: string): Promise<boolean> {
    const data = maybe(await this.db.from('students').select('id').eq('id', id).maybeSingle());
    return data !== null;
  }

  /** Open lessons of a rule from `cutoff` on; one that holds a sent report stays where it is. */
  async openOfRule(ruleId: string, cutoff: Date): Promise<OpenLesson[]> {
    const open = await readAll((from, to) =>
      this.db
        .from('lessons')
        .select(`id, status, starts_at, ${TOLD_MARK}`)
        .eq('rule_id', ruleId)
        .in('status', [...OPEN_LESSON_STATUSES])
        .gte('starts_at', cutoff.toISOString())
        .order('starts_at')
        .order('id')
        .range(from, to),
    );
    return wholeOpen(open);
  }

  /**
   * Lesson numbers (R-LES-03) for completed lessons, in parallel chunks so the URL stays short.
   * TODO(R-LES-03): v_lesson_sequence counts `completed` only; owner to confirm whether `late` counts.
   */
  async seq(lessonIds: readonly string[]): Promise<SeqMap> {
    const out = new Map<string, number>();
    const chunks = Array.from({ length: Math.ceil(lessonIds.length / SEQ_CHUNK) }, (_, i) => lessonIds.slice(i * SEQ_CHUNK, (i + 1) * SEQ_CHUNK));
    const reads = await Promise.all(chunks.map((ids) => this.db.from('v_lesson_sequence').select('lesson_id, student_id, seq').in('lesson_id', ids)));
    for (const { data, error } of reads) {
      if (error) throw pgError(error);
      for (const r of data) {
        if (r.lesson_id && r.student_id && r.seq !== null) out.set(`${r.lesson_id}:${r.student_id}`, r.seq);
      }
    }
    return out;
  }
}
