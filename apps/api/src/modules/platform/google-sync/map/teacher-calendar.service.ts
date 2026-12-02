import {
  TEACHER_CALENDAR_OWNERS,
  type TeacherCalendarOwner,
  type TeacherCalendarView,
} from '@ab/catalog';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { GoogleRuntime } from '@/modules/platform/google-sync/google-runtime';

const fail = (what: string, error: { message: string }) =>
  new Error(`google ${what} failed: ${error.message}`);
type Counts = Pick<TeacherCalendarView, 'managed' | 'script_event_present'>;

function dataOf<T>(
  r: { data: T | null; error: { message: string } | null },
  what: string,
): T | null {
  if (r.error) throw fail(what, r.error);
  return r.data;
}

/** The rpc returns one row; a missing row counts as nothing managed. */
function countsOf(rows: Counts[] | null): Counts {
  const [row] = rows ?? [];
  return { managed: row?.managed ?? 0, script_event_present: row?.script_event_present ?? 0 };
}

const ownerOf = (v: string): TeacherCalendarOwner =>
  (TEACHER_CALENDAR_OWNERS as readonly string[]).includes(v)
    ? (v as TeacherCalendarOwner)
    : 'script';

/** docs/24: a column write; the DB stamps, audits and queues the teacher's lessons. */
@Injectable()
export class TeacherCalendarService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly run: GoogleRuntime,
  ) {}

  async view(teacherId: string): Promise<TeacherCalendarView> {
    const [t, c] = await Promise.all([
      this.db
        .from('teachers')
        .select('id, calendar_owner, calendar_owner_changed_at')
        .eq('id', teacherId)
        .maybeSingle(),
      this.db.rpc('google_teacher_calendar_counts', { p_teacher_id: teacherId }),
    ]);
    const teacher = dataOf(t, 'teacher read');
    const counts = countsOf(dataOf(c, 'teacher counts'));
    if (!teacher) throw new NotFoundException();
    return {
      teacher_id: teacher.id,
      owner: ownerOf(teacher.calendar_owner),
      changed_at: teacher.calendar_owner_changed_at,
      ...counts,
    };
  }

  async setOwner(input: {
    teacherId: string;
    owner: TeacherCalendarOwner;
    actorId: string;
  }): Promise<TeacherCalendarView> {
    const { data, error } = await this.db
      .from('teachers')
      .update({ calendar_owner: input.owner, calendar_owner_changed_by: input.actorId })
      .eq('id', input.teacherId)
      .neq('calendar_owner', input.owner)
      .select('id');
    if (error) throw fail('teacher calendar owner write', error);
    if (data.length === 1) void this.run.job.kick();
    return this.view(input.teacherId);
  }
}
