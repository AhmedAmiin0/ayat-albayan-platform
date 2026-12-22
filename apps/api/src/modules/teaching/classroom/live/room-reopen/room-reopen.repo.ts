import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors/unwrap';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';

/** lessons.room_ended_at cleared (migration 20261117100100; service role). */
@Injectable()
export class RoomReopenRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(ClassroomSettings) private readonly settings: ClassroomSettings,
  ) {}

  /**
   * Clears the end in one conditional update and answers whether this call cleared it. Only this
   * column changes: the trigger tells a reopen from a moved lesson by starts_at staying the same.
   */
  async clear(lessonId: string): Promise<boolean> {
    const cleared = rows(
      await this.db
        .from('lessons')
        .update({ room_ended_at: null })
        .eq('id', lessonId)
        .not('room_ended_at', 'is', null)
        .select('id'),
    );
    return cleared.length > 0;
  }

  /** settings.end_for_all_before_min: the reopened room offers the end again from then. */
  async endBeforeMin(): Promise<number> {
    return (await this.settings.read()).end_for_all_before_min;
  }
}
