import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import { readChunked } from '@/common/db/read-all';
import { callRpc } from '@/modules/teaching/scheduling';
import { type KeepAnswer, keepAnswerSchema } from './keep-answer.schemas';
import type { AwayTeacher, KeepInput } from './leaves.types';

/** The leaves that still have open lessons, computed by the database (docs/81 §5.2). */
@Injectable()
export class LeavesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** By the next lesson; with an id only that leave, or none when nothing is left in it. */
  async open(timeOffId?: string) {
    const only = timeOffId === undefined ? {} : { p_time_off: timeOffId };
    return rows(await this.db.rpc('leaves_with_open_lessons', only));
  }

  async exists(timeOffId: string): Promise<boolean> {
    const leave = await this.db
      .from('teacher_time_off')
      .select('id')
      .eq('id', timeOffId)
      .maybeSingle();
    return maybe(leave) !== null;
  }

  /** Who is away; the days of a leave belong to the teacher's own zone. */
  async teachers(teacherIds: readonly string[]): Promise<Map<string, AwayTeacher>> {
    const teachers = await readChunked(teacherIds, (chunk) =>
      this.db.from('teachers').select('id, display_name_ar, tz').in('id', chunk),
    );
    return new Map(
      teachers.map(({ id, display_name_ar, tz }) => [id, { name: display_name_ar, tz }] as const),
    );
  }

  async keep(input: KeepInput): Promise<KeepAnswer> {
    const args = {
      p_lesson: input.lessonId,
      p_time_off: input.timeOffId,
      p_actor: input.actorId,
      p_expected_starts_at: input.expectedStartsAt,
    };
    return keepAnswerSchema.parse(await callRpc(this.db, 'keep_lesson_in_leave', args));
  }
}
