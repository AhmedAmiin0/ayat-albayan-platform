import { OCCUPYING_LESSON_STATUSES, type StandInPick, type UtcWindow } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import { readAll } from '@/common/db/read-all';
import { TeachersRepo } from '@/modules/people/teachers';
import { isTestAccount } from './stand-in-teacher.mapper';
import type { TeacherReads, TeachersAsked } from './stand-in-teachers.types';

const PROFILE = 'profile:profiles!teachers_profile_id_fkey(is_test, disabled_at)' as const;
const TEACHER_SELECT =
  `id, display_name_ar, gender, status, programs, max_students, ${PROFILE}` as const;
const PICKED_SELECT = `id, gender, status, ${PROFILE}` as const;

/** The teachers who could take a lesson and what fills their time. Service role: callers guard. */
@Injectable()
export class StandInTeachersRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly people: TeachersRepo,
  ) {}

  async read({
    span,
    studentIds,
    alwaysOpen,
  }: TeachersAsked): Promise<Omit<TeacherReads, 'pending'>> {
    const [teachers, loads, slots, timeOff, lessons, taught] = await Promise.all([
      this.active(),
      this.people.loads(),
      alwaysOpen ? null : this.slots(),
      this.timeOff(span),
      this.lessons(span),
      this.taught(studentIds),
    ]);
    return { teachers, loads, slots, timeOff, lessons, taught };
  }

  /** The one teacher the office picked by hand; null when nobody has this id. */
  async picked(id: string): Promise<StandInPick['teacher'] | null> {
    const row = maybe(
      await this.db.from('teachers').select(PICKED_SELECT).eq('id', id).maybeSingle(),
    );
    if (!row) return null;
    const { id: teacherId, gender, status } = row;
    return { id: teacherId, gender, status, is_test: isTestAccount(row) };
  }

  private async active() {
    return rows(
      await this.db.from('teachers').select(TEACHER_SELECT).eq('status', 'active').order('id'),
    );
  }

  private slots() {
    return readAll((from, to) =>
      this.db
        .from('teacher_availability')
        .select('teacher_id, weekday, start_time, end_time, tz')
        .order('id')
        .range(from, to),
    );
  }

  private timeOff(span: UtcWindow) {
    return readAll((from, to) =>
      this.db
        .from('teacher_time_off')
        .select('teacher_id, starts_at, ends_at')
        .lt('starts_at', span.to.toISOString())
        .gt('ends_at', span.from.toISOString())
        .order('id')
        .range(from, to),
    );
  }

  private lessons(span: UtcWindow) {
    return readAll((from, to) =>
      this.db
        .from('lessons')
        .select('id, teacher_id, starts_at, ends_at')
        .in('status', [...OCCUPYING_LESSON_STATUSES])
        .lt('starts_at', span.to.toISOString())
        .gt('ends_at', span.from.toISOString())
        .order('starts_at')
        .order('id')
        .range(from, to),
    );
  }

  /** One row a student with every teacher who held a lesson with them. */
  private async taught(studentIds: readonly string[]) {
    return rows(await this.db.rpc('taught_teachers', { p_students: [...studentIds] }));
  }
}
