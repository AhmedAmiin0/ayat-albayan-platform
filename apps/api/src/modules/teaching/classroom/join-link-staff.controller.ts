import { lessonJoinRoutes as routes } from '@ab/schedule';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { JoinLinkStaffService } from './join/join-link.staff.service';

/** A family link opened by a signed-in staff member: where their own staff room is. */
@ApiBearerAuth()
@Controller()
export class JoinLinkStaffController {
  constructor(private readonly links: JoinLinkStaffService) {}

  /** 404 link_invalid / lesson_not_found, 403 not their lesson. */
  @Route(routes.staffLessonOf)
  lessonOf(
    @RouteInput() { params }: RouteInputOf<typeof routes.staffLessonOf>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.links.lessonOf({ user, token: params.token });
  }
}
