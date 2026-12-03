import {
  TEACHER_CALENDAR_OWNERS,
  type TeacherCalendarOwner,
  type TeacherCalendarView,
} from '@ab/catalog';
import { Injectable, NotFoundException } from '@nestjs/common';
import { GoogleRuntime } from '@/modules/platform/google-sync/google-runtime';
import { TeacherCalendarRepo } from './teacher-calendar.repo';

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
    private readonly repo: TeacherCalendarRepo,
    private readonly run: GoogleRuntime,
  ) {}

  async view(teacherId: string): Promise<TeacherCalendarView> {
    const [t, c] = await Promise.all([
      this.repo.teacher(teacherId),
      this.repo.counts(teacherId),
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
    const { data, error } = await this.repo.setOwner(input);
    if (error) throw fail('teacher calendar owner write', error);
    if (data.length === 1) void this.run.job.kick();
    return this.view(input.teacherId);
  }
}
