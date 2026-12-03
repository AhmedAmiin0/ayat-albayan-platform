import type { TeacherCalendarOwner } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';

/** The teacher calendar owner reads and write; TeacherCalendarService answers their errors. */
@Injectable()
export class TeacherCalendarRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  teacher(teacherId: string) {
    return this.db
      .from('teachers')
      .select('id, calendar_owner, calendar_owner_changed_at')
      .eq('id', teacherId)
      .maybeSingle();
  }

  counts(teacherId: string) {
    return this.db.rpc('google_teacher_calendar_counts', { p_teacher_id: teacherId });
  }

  /** Changes the owner only when it differs; the ids of the rows it moved. */
  setOwner(input: { teacherId: string; owner: TeacherCalendarOwner; actorId: string }) {
    return this.db
      .from('teachers')
      .update({ calendar_owner: input.owner, calendar_owner_changed_by: input.actorId })
      .eq('id', input.teacherId)
      .neq('calendar_owner', input.owner)
      .select('id');
  }
}
