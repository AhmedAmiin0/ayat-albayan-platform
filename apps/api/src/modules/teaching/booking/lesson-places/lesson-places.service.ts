import {
  meetingModeOf,
  type PlacePreview,
  type PlaceResult,
  type PlaceScope,
  usesPlatform,
} from '@ab/schedule';
import { Injectable } from '@nestjs/common';
import { LessonEvents } from '@/common/infra/events/lesson-events';
import { gateConfirmations } from '@/common/rules/confirmations';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { MessageSender } from '@/modules/messaging/whatsapp';
import { BookingSettings } from '@/modules/teaching/booking/booking.settings';
import {
  confirmationDrafts,
  type MessageDraft,
} from '@/modules/teaching/booking/core/booking.messages';
import { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import type { BookingStudent } from '@/modules/teaching/booking/core/types';
import { LessonPlaceGuard } from './lesson-places.guard';
import { placeWrite } from './lesson-places.plan';
import { LessonPlacesRepo } from './lesson-places.repo';
import type { AddInput, PlaceLesson, PreviewInput, RemoveInput } from './lesson-places.types';

@Injectable()
export class LessonPlaceDeps {
  constructor(
    readonly policy: NotificationPolicy,
    readonly sender: MessageSender,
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

  async preview({ lessonId, query, user }: PreviewInput): Promise<PlacePreview> {
    await this.guard.student(query.studentId, user);
    const lesson = await this.repo.lesson(lessonId);
    const asked = { lessonId, ...query, scope: 'remaining' as PlaceScope };
    const [targets, balance, told] = await Promise.all([
      lesson.running ? this.repo.targets(asked) : null,
      this.repo.packageOf(query.studentId),
      query.action === 'add' && this.deps.policy.isOn('booking_confirmation'),
    ]);
    return { remaining: targets?.length ?? null, package: balance, family_told: told };
  }

  async add({ lessonId, body, user }: AddInput): Promise<PlaceResult> {
    const { studentId, scope, counted } = body;
    const student = await this.guard.student(studentId, user);
    const lesson = await this.repo.lesson(lessonId);
    const targets = await this.repo.targets({ lessonId, studentId, scope, action: 'add' });
    await this.guard.assertFree({ lesson, studentId, targets });
    const messages = await this.confirmation(lesson, student);
    const input = { lessonId, actorId: user.id, body };
    const done = await this.repo.change(placeWrite(input, { action: 'add', counted, messages }));
    await this.deps.events.changed(done.lessons);
    const told = messages.length > 0;
    if (told) void this.deps.sender.kick();
    return { lessons: done.lessons.length, family_told: told };
  }

  async remove({ lessonId, body, user }: RemoveInput): Promise<PlaceResult> {
    await this.guard.student(body.studentId, user);
    const input = { lessonId, actorId: user.id, body };
    const place = { action: 'remove' as const, counted: null, messages: [] as [] };
    const done = await this.repo.change(placeWrite(input, place));
    await this.deps.events.changed(done.lessons);
    return { lessons: done.lessons.length, family_told: false };
  }

  /** As a booking: no fixed link for a teacher in our classroom, nothing while the rule is off. */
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
      settings.meeting_link_auto,
    );
    const drafts = confirmationDrafts({
      students: [{ name: student.name, guardian: student.guardian }],
      firstStart: new Date(lesson.starts_at),
      meetingLink: classroom ? null : lesson.meeting_link,
    });
    return gateConfirmations(this.deps.policy, drafts);
  }
}
