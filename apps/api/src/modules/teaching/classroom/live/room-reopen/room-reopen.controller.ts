import { roomModerationRoutes as routes } from '@ab/schedule';
import { Controller, HttpCode, Inject } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { RoomReopenService } from './room-reopen.service';

/** Reopen a room ended for everyone: the lesson's teacher or an admin, while its time runs. */
@ApiBearerAuth()
@Controller()
export class RoomReopenController {
  constructor(@Inject(RoomReopenService) private readonly reopens: RoomReopenService) {}

  @Route(routes.reopenLesson)
  @HttpCode(200)
  reopen(
    @RouteInput() { params }: RouteInputOf<typeof routes.reopenLesson>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reopens.reopen({ user, lessonId: params.id });
  }
}
