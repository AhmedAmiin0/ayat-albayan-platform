import { TEACHER_LESSON_KEYS, type BookingRequest } from '@ab/shared';
import {
  bookingKindOf,
  type AcademyMeetingSwitches,
  type BookingKind,
  type BookingResult,
} from '@ab/schedule';
import { Injectable, Logger } from '@nestjs/common';
import { PushService } from '@/common/push/push.service';
import { NotificationPolicy } from '@/modules/messaging/notification-rules/policy/policy';
import { MessageSender } from '@/modules/messaging/whatsapp/sender/message.sender';
import { firstOrigin } from '@/common/http/public-origin';
import { TeacherLessonLinks } from '@/modules/teaching/lesson-links';
import { loadEnv } from '@/config/env/env';
import { teacherAlerts } from './teacher-alert.plan';
import { TeacherAlertRepo, type AlertLessonRow } from './teacher-alert.repo';
import type { PlaceChanged } from './teacher-alert.types';
import { alertV3, teacherNamed } from './teacher-alert.v3';

/** The shared services TeacherAlert talks to (one injectable: constructors stay at ≤ 4 params). */
@Injectable()
export class TeacherAlertDeps {
  constructor(
    readonly push: PushService,
    readonly policy: NotificationPolicy,
    readonly sender: MessageSender,
    readonly links: TeacherLessonLinks,
  ) {}
}

export type BookedEvent = { req: BookingRequest; result: BookingResult };

/** The lessons whose teacher has new students (each teacher's first one names the time). */
interface NewStudents {
  lessonIds: readonly string[];
  studentIds: readonly string[];
  kind: BookingKind;
  /** A student added to, or taken off, lessons the teacher has already (R-SCH-13). */
  change?: PlaceChanged;
}

/**
 * R-NOT-03: after a successful booking (the admin's and the assistant's wizard, trial / package /
 * makeup; never an instant lesson, which does not go through here), each distinct teacher gets ONE
 * bell row (kind new_student, its own rule in PushService) and, only while the teacher_new_student
 * rule is ON (legacy: settings.teacher_whatsapp_new_student; unreadable = off, logged by the
 * policy) and teacher_new_student is approved, ONE queued WhatsApp row through the usual sender
 * (its send gate, kill switch and allow-list). Then the sender is kicked. Never throws: the booking
 * is already saved.
 */
@Injectable()
export class TeacherAlert {
  private readonly log = new Logger(TeacherAlert.name);

  constructor(
    private readonly queries: TeacherAlertRepo,
    private readonly deps: TeacherAlertDeps,
  ) {}

  async afterBooking({ req, result }: BookedEvent): Promise<void> {
    const lessonIds = result.lessons.map((l) => l.id);
    await this.toTeachers({ lessonIds, studentIds: result.student_ids, kind: bookingKindOf(req) });
  }

  /** Any write that hands lessons to a teacher sends the same alert. */
  async toTeachers(input: NewStudents): Promise<void> {
    try {
      await this.alert(input);
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      this.log.warn(`teacher alert for lesson ${input.lessonIds[0] ?? '-'} failed: ${why}`);
    }
    void this.deps.sender.kick();
  }

  private async alert({ lessonIds, studentIds, kind, change }: NewStudents): Promise<void> {
    if (lessonIds.length === 0) return;
    const [lessons, students] = await Promise.all([
      this.queries.lessons(lessonIds),
      this.queries.students(studentIds),
    ]);
    const base = { lessons, students, kind, change, now: new Date() };
    for (const { push } of teacherAlerts(base)) if (push) await this.deps.push.notifyProfiles(push);
    if (!(await this.deps.policy.isOn('teacher_new_student'))) return;
    const sendable = await this.queries.sendable();
    const academy = await this.queries.academy();
    const named = lessons.map((l) => teacherNamed(l, academy));
    const wanted = TEACHER_LESSON_KEYS.some((k) => sendable.has(k));
    const parts = wanted ? await this.v3(named, academy) : undefined;
    const only = (key: string) => (sendable.has(key) ? parts : undefined);
    const versions = { v3: only('teacher_lesson_v3'), v4: only('teacher_lesson_v4') };
    // Only rows whose template can go, as the sender decides.
    const rows = teacherAlerts({ ...base, lessons: named, ...versions }).flatMap((p) =>
      p.message && sendable.has(p.message.template_key) ? [p.message] : [],
    );
    if (rows.length > 0) await this.queries.queue(rows);
  }

  /** teacher_lesson_v3's / _v4's room, Meet link and signed links per first lesson. */
  private async v3(lessons: readonly AlertLessonRow[], academy: AcademyMeetingSwitches) {
    const origin = firstOrigin(loadEnv().WEB_ORIGIN);
    return alertV3(lessons, { links: this.deps.links, academy, origin });
  }
}
