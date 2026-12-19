import {
  lessonRingRoutes as routes,
  type RingAnswered,
  type RingCall,
  type RingStarted,
  type RingState,
} from '@ab/shared';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { LessonRingService } from './lesson-ring.service';

type Input<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** The ring from inside the lesson (docs/76 §9): the teacher's, the family's, and the answer. */
@ApiBearerAuth()
@Controller()
export class LessonRingController {
  constructor(@Inject(LessonRingService) private readonly rings: LessonRingService) {}

  @Route(routes.teacherState)
  teacherState(
    @RouteInput() { params }: Input<'teacherState'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RingState> {
    return this.rings.state(user, params.id);
  }

  @Route(routes.teacherRing)
  @HttpCode(200)
  teacherRing(
    @RouteInput() { params, body }: Input<'teacherRing'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RingStarted> {
    return this.rings.ring(user, { lessonId: params.id, studentId: body.studentId });
  }

  @Route(routes.familyState)
  familyState(
    @RouteInput() { params }: Input<'familyState'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RingState> {
    return this.rings.familyState(user, { studentId: params.id, lessonId: params.lessonId });
  }

  @Route(routes.familyRing)
  @HttpCode(200)
  familyRing(
    @RouteInput() { params }: Input<'familyRing'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RingStarted> {
    return this.rings.familyRing(user, { studentId: params.id, lessonId: params.lessonId });
  }

  @Route(routes.call)
  call(
    @RouteInput() { params }: Input<'call'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RingCall> {
    return this.rings.call(user, params.id);
  }

  @Route(routes.answer)
  @HttpCode(200)
  answer(
    @RouteInput() { params, body }: Input<'answer'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RingAnswered> {
    return this.rings.answer(user, { ringId: params.id, answer: body.answer });
  }
}
