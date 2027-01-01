import { COUNTS_FOR_MONEY } from '@ab/money';
import type { Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { SlotPackage } from '@/modules/reporting/report-pdf/render/pdf-model';
import type { LessonStudent } from './report-file-name.types';

/** v_package_lessons.n: the lesson's place among the student's consuming lessons. */
export async function packageNOf(db: Db, pair: LessonStudent): Promise<number | null> {
  const row = maybe(await db.from('v_package_lessons').select('n').match(pair).maybeSingle());
  return row?.n ?? null;
}

interface SeriesLesson {
  id: string;
  /** schedule_rules.series_id: the group course; null when the lesson is in none. */
  series_id: string | null;
}

/** v_series_lessons.n: the place in the group course; a cancelled or moved lesson has none. */
export async function seriesNumberOf(db: Db, lesson: SeriesLesson): Promise<number | null> {
  const { id: lesson_id, series_id } = lesson;
  if (series_id === null) return null;
  const read = db.from('v_series_lessons').select('n').match({ lesson_id, series_id });
  return maybe(await read.maybeSingle())?.n ?? null;
}

/** An unused cancel holds no slot; a stopped one holds what it used (v_package_lessons, 991). */
export async function slotPackagesOf(db: Db, studentId: string): Promise<SlotPackage[]> {
  const res = await db
    .from('subscriptions')
    .select('id, lessons_total, lessons_used_before, lessons_used_at_stop, starts_on, created_at')
    .eq('student_id', studentId)
    .or(COUNTS_FOR_MONEY);
  return rows(res).map((p) => ({
    id: p.id,
    lessonsTotal: p.lessons_total,
    lessonsUsedBefore: p.lessons_used_before,
    lessonsUsedAtStop: p.lessons_used_at_stop,
    startsOn: p.starts_on,
    createdAt: p.created_at,
  }));
}
