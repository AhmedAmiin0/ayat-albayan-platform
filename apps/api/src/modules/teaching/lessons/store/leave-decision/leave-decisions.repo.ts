import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';

interface Asked {
  lessonId: string;
  timeOffId: string;
}
interface Span {
  teacher_id: string;
  starts_at: string;
  ends_at: string;
}

const SPAN = 'teacher_id, starts_at, ends_at' as const;

/** As the leaves list has it (docs/81 §5.2): the two overlap at all; touching ends do not. */
const touches = (lesson: Span, leave: Span): boolean =>
  lesson.teacher_id === leave.teacher_id &&
  Date.parse(lesson.starts_at) < Date.parse(leave.ends_at) &&
  Date.parse(lesson.ends_at) > Date.parse(leave.starts_at);

/** Service role: callers guard. */
@Injectable()
export class LeaveDecisionsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Open, answered by nobody, and still inside this leave. lessons_undecided_in_leave speaks of any
   * leave of the teacher and names none, so the days of the asked one are compared here: a lesson
   * of two leaves waits on the page of either, and on neither once its leave no longer touches it.
   */
  async waits({ lessonId, timeOffId }: Asked): Promise<boolean> {
    const [undecided, asked, days] = await Promise.all([
      this.db.rpc('lessons_undecided_in_leave', { p_lessons: [lessonId] }),
      this.db.from('lessons').select(SPAN).eq('id', lessonId).maybeSingle(),
      this.db.from('teacher_time_off').select(SPAN).eq('id', timeOffId).maybeSingle(),
    ]);
    const lesson = maybe(asked);
    const leave = maybe(days);
    const open = rows(undecided).length > 0;
    return open && lesson !== null && leave !== null && touches(lesson, leave);
  }
}
