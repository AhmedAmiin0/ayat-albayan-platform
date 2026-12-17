import { teacherLessonRoutes as routes, type LessonView } from '@ab/schedule';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { LessonViews } from '@/modules/teaching/lessons/store/lesson-views';
import { TeacherAnswerService } from './teacher-answer.service';

type In<K extends 'acceptRequest' | 'declineRequest'> = RouteInputOf<(typeof routes)[K]>;

/** The teacher's accept / decline answer to a family request for their own lesson. */
@ApiBearerAuth()
@Controller()
export class TeacherRequestsController {
  constructor(
    @Inject(TeacherAnswerService) private readonly answers: TeacherAnswerService,
    @Inject(LessonViews) private readonly views: LessonViews,
  ) {}

  @Route(routes.acceptRequest)
  @HttpCode(200)
  async accept(
    @RouteInput() { params }: In<'acceptRequest'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonView> {
    const lessonId = await this.answers.accept({ requestId: params.id, actor: user });
    return this.views.one(lessonId, user.role);
  }

  @Route(routes.declineRequest)
  @HttpCode(200)
  async decline(
    @RouteInput() { params, body }: In<'declineRequest'>,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonView> {
    const input = { requestId: params.id, actor: user, note: body.note };
    return this.views.one(await this.answers.decline(input), user.role);
  }
}
