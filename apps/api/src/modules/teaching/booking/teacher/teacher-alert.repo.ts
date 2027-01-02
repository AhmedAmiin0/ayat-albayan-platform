import type { AcademyMeetingSwitches } from '@ab/schedule';
import { TEACHER_LESSON_KEYS } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import type { QueuedMessage } from '@/modules/messaging/reminders/queued-row';
import { queueMessages } from '@/modules/messaging/reminders/reminders.repo';
import { sendableTemplates } from '@/modules/messaging/whatsapp';
import { pgError } from '@/common/db/errors';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import type { AlertLesson } from './teacher-alert.plan';

/** The templates the alert can go as: teacher_lesson_v4, then _v3, else its own. */
const ALERT_KEYS: readonly string[] = ['teacher_new_student', ...TEACHER_LESSON_KEYS];

/** An alert lesson with its teacher's meeting_mode and its rule's package (v3's room). */
export type AlertLessonRow = AlertLesson & {
  teacher: { meeting_mode: string | null } | null;
  rule?: { package: string | null } | null;
};

/** Reads and the idempotent queue write of the teacher's new-student alert (R-NOT-03). */
@Injectable()
export class TeacherAlertRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly settings: BookingSettings,
  ) {}

  async lessons(ids: readonly string[]): Promise<AlertLessonRow[]> {
    const { data, error } = await this.db
      .from('lessons')
      .select('id, starts_at, ends_at, meeting_link, teacher:teachers(id, profile_id, phone_e164, tz, display_name_ar, status, meeting_mode, profile:profiles!teachers_profile_id_fkey(disabled_at)), rule:schedule_rules!lessons_rule_id_fkey(package)')
      .in('id', [...ids]);
    if (error) throw pgError(error);
    return data;
  }

  async students(ids: readonly string[]): Promise<{ id: string; name: string; code: string | null }[]> {
    if (ids.length === 0) return [];
    const { data, error } = await this.db.from('students').select('id, name, code').in('id', [...ids]);
    if (error) throw pgError(error);
    // The booking's order (the wizard's), not the database's.
    return ids.flatMap((id) => data.filter((s) => s.id === id).map((s) => ({ id: s.id, name: s.name ?? '', code: s.code })));
  }

  /**
   * Which of ALERT_KEYS are sendable: approved, or (teacher_new_student on a crm line) its CRM
   * template teacher_lesson_v2 is (template-gate.repo.ts, as the sender).
   */
  async sendable(): Promise<Set<string>> {
    const rows = await sendableTemplates(this.db);
    return new Set(rows.map((t) => t.key).filter((k) => ALERT_KEYS.includes(k)));
  }

  /** The academy defaults of a teacher whose meeting_mode is null (lessonAcademyDefault). */
  async academy(): Promise<AcademyMeetingSwitches> {
    const { meeting_link_auto, trial_lessons_platform } = await this.settings.read();
    return { meeting_link_auto, trial_lessons_platform };
  }

  queue(rows: readonly QueuedMessage[]): Promise<number> {
    return queueMessages(this.db, rows);
  }
}
