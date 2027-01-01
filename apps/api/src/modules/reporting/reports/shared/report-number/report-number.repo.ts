import { COUNTS_FOR_MONEY } from '@ab/money';
import { countsOnPackage } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { seriesNumberOf, type SlotPackage } from '@/modules/reporting/report-pdf';
import { lessonNumbersOf, SLOT_COLUMNS, slotOf } from './report-number.mapper';
import type { EarlierQuery, NumberedLesson, NumberRow } from './report-number.types';

// One head count per student whose lesson has no number yet: PostgREST cannot count per group in
// one call, and a lesson has a few students.

/** The lesson number on the report form (R-LES-03, R-SUB-03). */
@Injectable()
export class ReportNumberRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The number beside the package size on the form: report-number.mapper. */
  async lessonNumbers(
    lesson: NumberedLesson,
    studentIds: readonly string[],
  ): Promise<Map<string, number>> {
    if (studentIds.length === 0) return new Map();
    if (!countsOnPackage(lesson.rule)) return this.inSeries(lesson, studentIds);
    const packages = await this.slotPackages(studentIds);
    const held = studentIds.filter((id) => packages.has(id));
    const [sequence, inPackage] = await Promise.all([
      this.sequence(
        lesson,
        studentIds.filter((id) => !packages.has(id)),
      ),
      this.packageNumbers(lesson, held),
    ]);
    return lessonNumbersOf({ sequence, inPackage, packages });
  }

  /** A lesson of a group course has one number for all its children. */
  private async inSeries(lesson: NumberedLesson, ids: readonly string[]) {
    const series_id = lesson.rule?.series_id ?? null;
    const n = await seriesNumberOf(this.db, { id: lesson.id, series_id });
    return new Map(n === null ? [] : ids.map((id) => [id, n] as const));
  }

  /** Issue A5: v_lesson_sequence.seq once completed, else completed lessons before plus one. */
  private async sequence(lesson: NumberedLesson, ids: readonly string[]) {
    if (ids.length === 0) return new Map<string, number>();
    const { data, error } = await this.db
      .from('v_lesson_sequence')
      .select('student_id, seq')
      .eq('lesson_id', lesson.id);
    if (error) throw pgError(error);
    const known = data.map((r) => [r.student_id, r.seq] as const);
    return this.withEarlier({ view: 'v_lesson_sequence', lesson, ids }, known);
  }

  /** v_package_lessons.n, else the consuming lessons before plus one (a lesson not ended yet). */
  private async packageNumbers(lesson: NumberedLesson, ids: readonly string[]) {
    if (ids.length === 0) return new Map<string, number>();
    const { data, error } = await this.db
      .from('v_package_lessons')
      .select('student_id, n')
      .eq('lesson_id', lesson.id);
    if (error) throw pgError(error);
    const known = data.map((r) => [r.student_id, r.n] as const);
    return this.withEarlier({ view: 'v_package_lessons', lesson, ids }, known);
  }

  private async withEarlier(q: EarlierQuery, known: readonly NumberRow[]) {
    const out = new Map<string, number>();
    for (const [id, n] of known) if (id && n !== null && q.ids.includes(id)) out.set(id, n);
    const missing = q.ids.filter((s) => !out.has(s));
    const counts = await Promise.all(missing.map((id) => this.earlierCount(q, id)));
    missing.forEach((id, i) => out.set(id, (counts[i] ?? 0) + 1));
    return out;
  }

  /** Earlier lessons of one student in `q.view`, as a head count (no rows read). */
  private async earlierCount(q: EarlierQuery, studentId: string): Promise<number> {
    const { count, error } = await this.db
      .from(q.view)
      .select('lesson_id', { count: 'exact', head: true })
      .eq('student_id', studentId)
      .lt('starts_at', q.lesson.starts_at);
    if (error) throw pgError(error);
    return count ?? 0;
  }

  /** The packages that hold lessons (as the PDF reads them): an unused cancel holds none. */
  private async slotPackages(studentIds: readonly string[]): Promise<Map<string, SlotPackage[]>> {
    const { data, error } = await this.db
      .from('subscriptions')
      .select(SLOT_COLUMNS)
      .in('student_id', [...studentIds])
      .or(COUNTS_FOR_MONEY);
    if (error) throw pgError(error);
    const out = new Map<string, SlotPackage[]>();
    for (const p of data) out.set(p.student_id, [...(out.get(p.student_id) ?? []), slotOf(p)]);
    return out;
  }
}
