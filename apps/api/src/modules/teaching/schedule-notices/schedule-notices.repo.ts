import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';
import { readAll } from '@/common/db/read-all';
import {
  approvedTemplates,
  queueMessages,
  type QueuedMessage,
} from '@/modules/messaging/reminders';
import type { NoticeLessonRow, TakenLessonRow } from './notice.build';
import type { NoticeKey, NoticeStudent } from './notice.types';
import type { FirstTeacher } from './stand-in/stand-in.types';

const LESSON_SELECT =
  'id, starts_at, stand_in_for, teacher:teachers(id, profile_id, phone_e164, tz, display_name_ar, status, profile:profiles!teachers_profile_id_fkey(disabled_at)), lesson_students(student:students(id, name, tz, profile_id, guardian:guardians(id, name, phone_e164, tz, profile_id)))' as const;
const TAKEN_SELECT =
  'id, starts_at, stand_in_for, teacher:teachers(id, profile_id, phone_e164, tz, display_name_ar, status, profile:profiles!teachers_profile_id_fkey(disabled_at))' as const;
const BACK_SELECT =
  'id, starts_at, stand_in_for, teacher:teachers(id, profile_id, phone_e164, tz, display_name_ar, status, profile:profiles!teachers_profile_id_fkey(disabled_at)), lesson_students!inner(student_id)' as const;
const STUDENT_SELECT =
  'id, name, tz, profile_id, guardian:guardians(id, name, phone_e164, tz, profile_id)' as const;

/** The lessons a resume brings back: the student's, on the rules its pause held. */
interface LessonsBackQuery {
  studentId: string;
  ruleIds: readonly string[];
  after: Date;
}

/** Reads and the idempotent queue write of the schedule-change notices. */
@Injectable()
export class ScheduleNoticesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The lesson with its teacher and every student on it (and their guardian). */
  async lesson(id: string): Promise<NoticeLessonRow | null> {
    const data = maybe(
      await this.db.from('lessons').select(LESSON_SELECT).eq('id', id).maybeSingle(),
    );
    return data;
  }

  async teacher(id: string): Promise<FirstTeacher | null> {
    const found = this.db.from('teachers').select('profile_id, tz').eq('id', id);
    return maybe(await found.maybeSingle());
  }

  async student(id: string): Promise<NoticeStudent | null> {
    const data = maybe(
      await this.db.from('students').select(STUDENT_SELECT).eq('id', id).maybeSingle(),
    );
    return data;
  }

  /** The lessons a pause took (cancelled, or left in a group), with their teachers. */
  async lessons(ids: readonly string[]): Promise<TakenLessonRow[]> {
    if (ids.length === 0) return [];
    const { data, error } = await this.db
      .from('lessons')
      .select(TAKEN_SELECT)
      .in('id', [...ids]);
    if (error) throw pgError(error);
    return data;
  }

  /** The rules a pause held: its own (rule_ids) and the group ones it took the student out of. */
  async pauseRules(pauseId: string): Promise<string[]> {
    const data = maybe(
      await this.db
        .from('course_pauses')
        .select('rule_ids, shared_rule_ids')
        .eq('id', pauseId)
        .maybeSingle(),
    );
    return data ? [...data.rule_ids, ...data.shared_rule_ids] : [];
  }

  /** The student's open lessons of `ruleIds` after `after`, the first one back first. */
  async lessonsBack(q: LessonsBackQuery): Promise<TakenLessonRow[]> {
    if (q.ruleIds.length === 0) return [];
    const found = await readAll((from, to) =>
      this.db
        .from('lessons')
        .select(BACK_SELECT)
        .eq('lesson_students.student_id', q.studentId)
        .in('rule_id', [...q.ruleIds])
        .in('status', ['scheduled', 'confirmed'])
        .gt('starts_at', q.after.toISOString())
        .order('starts_at')
        .order('id')
        .range(from, to),
    );
    return found.map(({ id, starts_at, stand_in_for, teacher }) => ({
      id,
      starts_at,
      stand_in_for,
      teacher,
    }));
  }

  /** The template gate: queued only once the CRM / Meta approved it (as every producer). */
  async approved(key: NoticeKey): Promise<boolean> {
    return (await approvedTemplates(this.db, [key])).has(key);
  }

  /** insert … on conflict (dedup_key) do nothing: how many rows were new. */
  queue(rows: readonly QueuedMessage[]): Promise<number> {
    return queueMessages(this.db, rows);
  }
}
