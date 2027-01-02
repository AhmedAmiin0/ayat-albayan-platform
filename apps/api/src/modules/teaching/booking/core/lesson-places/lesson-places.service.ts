import {
  lessonAcademyDefault,
  meetingModeOf,
  type PlaceAction,
  type PlaceResult,
  type StudentRemove,
  usesPlatform,
} from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { gateConfirmations } from '@/common/rules/confirmations';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import {
  confirmationDrafts,
  type MessageDraft,
} from '@/modules/teaching/booking/core/booking.messages';
import { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import type { BookingStudent } from '@/modules/teaching/booking/core/types';
import { TeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.service';
import { LessonPlaceGuard } from './lesson-places.guard';
import { placeWrite } from './lesson-places.plan';
import { LessonPlacesRepo } from './lesson-places.repo';
import type { PlaceChange } from './lesson-places.schemas';
import type { AddInput, PlaceLesson, RemoveInput } from './lesson-places.types';

@Injectable()
export class LessonPlaceDeps {
  constructor(
    readonly policy: NotificationPolicy,
    readonly alert: TeacherAlert,
    readonly events: LessonEvents,
    readonly settings: BookingSettings,
  ) {}
}

/** R-SCH-13: a student on, or off, a lesson that is already booked. */
@Injectable()
export class LessonPlaces {
  constructor(
    private readonly repo: LessonPlacesRepo,
    private readonly booking: BookingRepo,
    private readonly guard: LessonPlaceGuard,
    private readonly deps: LessonPlaceDeps,
  ) {}

  async add({ lessonId, body, user }: AddInput): Promise<PlaceResult> {
    const { studentId, scope, counted } = body;
    const student = await this.guard.student(studentId, user);
    const lesson = await this.guard.lesson(lessonId, user);
    const targets = await this.repo.targets({ lessonId, studentId, scope, action: 'add' });
    await this.guard.assertFree({ lesson, studentId, targets });
    const messages = await this.confirmation(lesson, student);
    const input = { lessonId, actorId: user.id, body };
    const done = await this.repo.change(placeWrite(input, { action: 'add', counted, messages }));
    await this.changed(done, body, 'add');
    return { lessons: done.lessons.length, family_told: messages.length > 0 };
  }

  async remove({ lessonId, body, user }: RemoveInput): Promise<PlaceResult> {
    await this.guard.student(body.studentId, user);
    await this.guard.lesson(lessonId, user);
    const input = { lessonId, actorId: user.id, body };
    const place = { action: 'remove' as const, counted: null, messages: [] as [] };
    const done = await this.repo.change(placeWrite(input, place));
    const [firstLessonId] = done.lessons;
    await this.deps.events.studentLeft({ firstLessonId, studentId: body.studentId });
    await this.changed(done, body, 'remove');
    return { lessons: done.lessons.length, family_told: false };
  }

  /** The balances, and the teacher as after a booking; a replay told them already. */
  private async changed(done: PlaceChange, body: StudentRemove, action: PlaceAction) {
    await this.deps.events.changed(done.lessons);
    if (done.replayed) return;
    const change = { id: body.clientRequestId, action, scope: body.scope };
    const about = { lessonIds: done.lessons, studentIds: [body.studentId], change };
    await this.deps.alert.toTeachers({ ...about, kind: 'package' });
  }

  /** As a booking: no fixed link for a lesson in our classroom, nothing while the rule is off. */
  private async confirmation(
    lesson: PlaceLesson,
    student: BookingStudent,
  ): Promise<MessageDraft[]> {
    const [teacher, settings] = await Promise.all([
      this.booking.teacher(lesson.teacher_id),
      this.deps.settings.read(),
    ]);
    const classroom = usesPlatform(
      meetingModeOf(teacher?.meeting_mode),
      lessonAcademyDefault(lesson.package, settings),
    );
    const drafts = confirmationDrafts({
      students: [{ name: student.name, guardian: student.guardian }],
      firstStart: new Date(lesson.starts_at),
      meetingLink: classroom ? null : lesson.meeting_link,
    });
    return gateConfirmations(this.deps.policy, drafts);
  }
}
