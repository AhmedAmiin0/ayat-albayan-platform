import { lessonCallRoutes as routes, type LessonCallState, type RingStarted } from '@ab/schedule';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { LessonCallAccess } from './lesson-call.access';
import { LessonCallService } from './lesson-call.service';

type Input<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/**
 * Ring to join (docs/79): staff ring a student of the lesson, the family rings its teacher. A
 * lesson the login may not ring is 404; refusals are 403 call_disabled / call_window_closed /
 * already_in_room and 409 daily_limit.
 */
@ApiBearerAuth()
@Controller()
export class LessonCallController {
  constructor(
    @Inject(LessonCallAccess) private readonly access: LessonCallAccess,
    @Inject(LessonCallService) private readonly calls: LessonCallService,
  ) {}

  @Route(routes.staffState)
  async staffState(
    @RouteInput() { params, query }: Input<'staffState'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonCallState> {
    const call = { user, lessonId: params.id, studentId: query.student };
    return this.calls.state(await this.access.staff(call));
  }

  @Route(routes.staffRing)
  @HttpCode(200)
  async staffRing(
    @RouteInput() { params, body }: Input<'staffRing'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RingStarted> {
    const call = { user, lessonId: params.id, studentId: body.studentId };
    return this.calls.ring(await this.access.staff(call));
  }

  @Route(routes.familyState)
  async familyState(
    @RouteInput() { params }: Input<'familyState'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonCallState> {
    const call = { user, lessonId: params.lessonId, studentId: params.id };
    return this.calls.state(await this.access.family(call));
  }

  @Route(routes.familyRing)
  @HttpCode(200)
  async familyRing(
    @RouteInput() { params }: Input<'familyRing'>,
    @CurrentUser() user: AuthUser,
  ): Promise<RingStarted> {
    const call = { user, lessonId: params.lessonId, studentId: params.id };
    return this.calls.ring(await this.access.family(call));
  }
}
