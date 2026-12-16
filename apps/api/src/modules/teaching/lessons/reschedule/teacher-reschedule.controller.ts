import { teacherLessonRoutes as routes, type LessonView } from '@ab/schedule';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { LessonViews } from '@/modules/teaching/lessons/store/lesson-views';
import { TeacherRescheduleService } from './teacher-reschedule.service';

type RescheduleIn = RouteInputOf<typeof routes.reschedule>;

/** POST /teachers/me/lessons/:id/reschedule: 403 on another teacher's lesson. */
@ApiBearerAuth()
@Controller()
export class TeacherRescheduleController {
  constructor(
    @Inject(TeacherRescheduleService) private readonly moves: TeacherRescheduleService,
    @Inject(LessonViews) private readonly views: LessonViews,
  ) {}

  @Route(routes.reschedule)
  @HttpCode(200)
  async reschedule(
    @RouteInput() { params, body }: RescheduleIn,
    @CurrentUser() user: AuthUser,
  ): Promise<LessonView> {
    const newId = await this.moves.reschedule({ lessonId: params.id, body, actor: user });
    return this.views.one(newId, user.role);
  }
}
