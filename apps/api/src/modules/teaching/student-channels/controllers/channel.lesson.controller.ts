import { channelLessonRoutes as routes } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { ChannelLessonService } from '@/modules/teaching/student-channels/lesson-live';

type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/**
 * A chat's next call window and running lesson (docs/72 Part 7 items 3, 4): the call button and
 * the running-lesson banner; the teacher's list lights the chat list. Never a phone.
 */
@ApiBearerAuth()
@Controller()
export class ChannelLessonController {
  constructor(private readonly lessons: ChannelLessonService) {}

  @Route(routes.teacherWindow)
  teacherWindow(@RouteInput() { params }: In<'teacherWindow'>, @CurrentUser() user: AuthUser) {
    return this.lessons.teacherWindow({ user, studentId: params.id });
  }

  @Route(routes.portalWindow)
  portalWindow(@RouteInput() { params }: In<'portalWindow'>, @CurrentUser() user: AuthUser) {
    return this.lessons.portalWindow({ user, studentId: params.id });
  }

  @Route(routes.teacherRunning)
  teacherRunning(@RouteInput() { params }: In<'teacherRunning'>, @CurrentUser() user: AuthUser) {
    return this.lessons.teacherRunning({ user, studentId: params.id });
  }

  @Route(routes.portalRunning)
  portalRunning(@RouteInput() { params }: In<'portalRunning'>, @CurrentUser() user: AuthUser) {
    return this.lessons.portalRunning({ user, studentId: params.id });
  }

  @Route(routes.teacherRunningAll)
  teacherRunningAll(@CurrentUser() user: AuthUser) {
    return this.lessons.teacherRunningAll(user);
  }
}
