import type { RingAnswered, RingCall, RingStarted, RingState } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { conflict, httpError, notFound } from '@/common/http/errors';
import { PushService } from '@/common/push/push.service';
import { LessonRingAccess } from './lesson-ring.access';
import { callerNameOf, calleeOf, callOf, stateOf, viewOf } from './lesson-ring.mapper';
import { LessonRingRepo } from './lesson-ring.repo';
import { calleesOf, factsOf, isCallee, leftOf, refusalOf, statusOf } from './lesson-ring.rules';
import { LessonRingSettings } from './lesson-ring.settings';
import type {
  FamilyLessonCall,
  RingAnswerCall,
  RingStart,
  RingWithLesson,
  TeacherRingCall,
} from './lesson-ring.types';

const TO_FAMILY = 'teacher_to_family';
const TO_TEACHER = 'family_to_teacher';

/**
 * The ring from inside the lesson (docs/76 §9): the teacher rings a student's family, the family
 * rings the teacher, each phone rings 30 s with a call screen that joins the lesson or declines.
 */
@Injectable()
export class LessonRingService {
  constructor(
    @Inject(LessonRingAccess) private readonly access: LessonRingAccess,
    @Inject(LessonRingRepo) private readonly repo: LessonRingRepo,
    @Inject(LessonRingSettings) private readonly settings: LessonRingSettings,
    @Inject(PushService) private readonly push: PushService,
  ) {}

  /** One callee per student of the lesson. */
  async state(actor: AuthUser, lessonId: string): Promise<RingState> {
    const [lesson, rings, switches] = await Promise.all([
      this.access.teacher(actor, lessonId),
      this.repo.ringsOf(lessonId),
      this.settings.read(),
    ]);
    const now = new Date();
    const callees = lesson.students.map((student) => {
      const facts = factsOf({ direction: TO_FAMILY, lesson, student, rings, switches, now });
      return calleeOf({ student_id: student.id, name: student.name, code: student.code }, facts);
    });
    return stateOf(lesson, callees, now);
  }

  /** The one callee is the teacher, under the family's own student. */
  async familyState(actor: AuthUser, call: FamilyLessonCall): Promise<RingState> {
    const [{ lesson, student }, rings, switches] = await Promise.all([
      this.access.family(actor, call),
      this.repo.ringsOf(call.lessonId),
      this.settings.read(),
    ]);
    const now = new Date();
    const facts = factsOf({ direction: TO_TEACHER, lesson, student, rings, switches, now });
    const who = { student_id: student.id, name: lesson.teacher?.name ?? '', code: null };
    return stateOf(lesson, [calleeOf(who, facts)], now);
  }

  async ring(actor: AuthUser, call: TeacherRingCall): Promise<RingStarted> {
    const [lesson, rings, switches] = await Promise.all([
      this.access.teacher(actor, call.lessonId),
      this.repo.ringsOf(call.lessonId),
      this.settings.read(),
    ]);
    const student = lesson.students.find((s) => s.id === call.studentId);
    if (!student) throw notFound('student_not_found');
    return this.start({ actor, direction: TO_FAMILY, lesson, student, rings, switches });
  }

  async familyRing(actor: AuthUser, call: FamilyLessonCall): Promise<RingStarted> {
    const [{ lesson, student }, rings, switches] = await Promise.all([
      this.access.family(actor, call),
      this.repo.ringsOf(call.lessonId),
      this.settings.read(),
    ]);
    return this.start({ actor, direction: TO_TEACHER, lesson, student, rings, switches });
  }

  async call(actor: AuthUser, ringId: string): Promise<RingCall> {
    return callOf(await this.calleeRing(actor, ringId), new Date());
  }

  /** A decline touches only the ring: the lesson, its requests and the attend answers stay. */
  async answer(actor: AuthUser, call: RingAnswerCall): Promise<RingAnswered> {
    await this.calleeRing(actor, call.ringId);
    const now = new Date();
    const answer = { id: call.ringId, answer: call.answer, by: actor.id, now };
    const ring = await this.repo.answerRing(answer);
    if (!ring) throw httpError(410, 'ring_over');
    return { status: statusOf(ring, now) };
  }

  /** The 404 of an unknown ring too, so a ring id never tells whether it exists. */
  private async calleeRing(actor: AuthUser, ringId: string): Promise<RingWithLesson> {
    const found = await this.repo.ringById(ringId);
    if (found === null || !isCallee(found, actor.id)) throw notFound('ring_not_found');
    return found;
  }

  /**
   * Straight to PushService in the request, not through the outbox: its 5 s drain is too slow for a
   * 30 s ring. notifyProfiles never throws, so a push failure leaves the ring in place.
   */
  private async start(input: RingStart): Promise<RingStarted> {
    const now = new Date();
    const facts = factsOf({ ...input, now });
    const refusal = refusalOf(facts);
    if (refusal) throw conflict(refusal);
    const { lesson, student, direction } = input;
    const ring = await this.repo.insertRing({
      lesson_id: lesson.id,
      student_id: student.id,
      direction,
      seq: facts.rings.length + 1,
      caller_profile_id: input.actor.id,
    });
    const sides = { teacher: lesson.teacher, student };
    await this.push.notifyProfiles({
      kind: 'lesson_ring_call',
      subject: `ring:${ring.id}`,
      vars: { name: callerNameOf(direction, sides) },
      data: { ringId: ring.id, lessonId: lesson.id, studentId: student.id },
      profileIds: calleesOf(direction, sides),
    });
    const left = leftOf([...facts.rings, ring]);
    return { server_now: now.toISOString(), ring: viewOf(ring, now), left };
  }
}
