import type { Tables } from '@ab/db';
import { OPEN_LESSON_STATUSES } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { readAll } from '@/common/db/read-all';

/** Never reasons, attendance, notes or money; meeting link and mode are included. */
const SALES_SCHEDULE_SELECT =
  'id, starts_at, ends_at, status, makeup_of_id, meeting_link, teacher_confirmed_at, rule:schedule_rules!lessons_rule_id_fkey(package), teacher:teachers(id, display_name_ar, display_name_en, tz, meeting_mode), lesson_students(student:students(id, code, name, tz))' as const;

export interface SalesScheduleRow {
  id: string;
  starts_at: string;
  ends_at: string;
  status: Tables<'lessons'>['status'];
  makeup_of_id: string | null;
  /** Optional in test fakes. */
  meeting_link?: string | null;
  /** docs/46 D1; optional in test fakes. */
  teacher_confirmed_at?: string | null;
  rule: { package: string | null } | null;
  /** tz and meeting_mode optional in test fakes. */
  teacher: {
    id: string;
    display_name_ar: string;
    display_name_en: string | null;
    tz?: string;
    meeting_mode?: string | null;
  } | null;
  lesson_students: {
    student: { id: string; code: string | null; name: string; tz?: string } | null;
  }[];
}

export interface UpcomingRow {
  starts_at: string;
  lesson_students: { student_id: string }[];
}

/** No lesson lasts this long: the start bound of overlapping() (keeps lessons_time_idx in use). */
const LONGEST_LESSON_MS = 24 * 60 * 60 * 1000;

interface DayRange {
  from: Date;
  to: Date;
  teacherId?: string | undefined;
}

/** Service role; one Riyadh day and the next open lessons; each select is a whitelist. */
@Injectable()
export class SalesScheduleRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Overlapping, not starting inside, so a lesson across midnight is on both days. A month grid
   * passes max_rows, so it is read page by page in a total order.
   */
  overlapping(range: DayRange): Promise<SalesScheduleRow[]> {
    const since = new Date(range.from.getTime() - LONGEST_LESSON_MS).toISOString();
    return readAll<SalesScheduleRow>((from, to) => {
      let query = this.db
        .from('lessons')
        .select(SALES_SCHEDULE_SELECT)
        .gte('starts_at', since)
        .gt('ends_at', range.from.toISOString())
        .lt('starts_at', range.to.toISOString())
        .neq('status', 'rescheduled');
      if (range.teacherId) query = query.eq('teacher_id', range.teacherId);
      return query.order('starts_at').order('id').range(from, to);
    });
  }

  /** Open lessons starting inside [from, to), by start, with their students' ids only. */
  async upcoming(range: DayRange): Promise<UpcomingRow[]> {
    const data = rows(
      await this.db
        .from('lessons')
        .select('starts_at, lesson_students(student_id)')
        .gte('starts_at', range.from.toISOString())
        .lt('starts_at', range.to.toISOString())
        .in('status', [...OPEN_LESSON_STATUSES])
        .order('starts_at'),
    );
    return data;
  }
}
