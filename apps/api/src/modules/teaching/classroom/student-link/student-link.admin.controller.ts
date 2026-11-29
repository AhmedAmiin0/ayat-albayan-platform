import { lessonRoomRoutes as routes } from '@ab/schedule';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StudentLinkAdminService } from './student-link.admin.service';

type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** Admin: create or rotate the student's long-lived link. */
@ApiBearerAuth()
@Controller()
export class StudentLinkAdminController {
  constructor(private readonly links: StudentLinkAdminService) {}

  @Route(routes.issueStudentLink)
  @HttpCode(200)
  issue(@RouteInput() { params }: In<'issueStudentLink'>, @CurrentUser() user: AuthUser) {
    return this.links.issue({ studentId: params.id, actorId: user.id });
  }
}
