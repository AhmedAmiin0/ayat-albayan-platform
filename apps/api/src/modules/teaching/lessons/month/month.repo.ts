import type { Gender, LessonStatus, Program } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { readAll } from '@/common/db/read-all';
import type { LessonWindow } from '@/modules/teaching/lessons/lessons.repo';

/** Only what a month cell draws: no link, note, reason, attendance or money. */
const MONTH_LESSON_SELECT =
  'id, starts_at, ends_at, status, teacher_id, makeup_of_id, rule:schedule_rules!lessons_rule_id_fkey(package), lesson_students(student:students(id, name))' as const;

export interface MonthLessonRow {
  id: string;
  starts_at: string;
  ends_at: string;
  status: LessonStatus;
  teacher_id: string;
  makeup_of_id: string | null;
  rule: { package: string | null } | null;
  lesson_students: { student: { id: string; name: string } | null }[];
}

export interface MonthTeacherRow {
  id: string;
  display_name_ar: string;
  display_name_en: string | null;
  gender: Gender;
  programs: Program[];
}

/** Service role; the controller is admin only. Two reads for the whole grid. */
@Injectable()
export class MonthRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async teachers(w: LessonWindow): Promise<MonthTeacherRow[]> {
    let q = this.db
      .from('teachers')
      .select('id, display_name_ar, display_name_en, gender, programs');
    if (w.teacherId) q = q.eq('id', w.teacherId);
    return rows(await q.order('display_name_ar').order('id'));
  }

  /** starts_at ∈ [from, to), every status, by start; the window is at most 42 days. */
  lessons(w: LessonWindow): Promise<MonthLessonRow[]> {
    return readAll((from, to) => {
      let q = this.db
        .from('lessons')
        .select(MONTH_LESSON_SELECT)
        .gte('starts_at', w.from.toISOString())
        .lt('starts_at', w.to.toISOString());
      if (w.teacherId) q = q.eq('teacher_id', w.teacherId);
      return q.order('starts_at').order('id').range(from, to);
    });
  }
}
