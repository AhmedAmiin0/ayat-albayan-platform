import { lessonRoomRoutes as routes, type RoomJoinResult } from '@ab/schedule';
import { Body, Controller, HttpCode, Ip, Param } from '@nestjs/common';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StudentLinkService } from './student-link.service';

type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;

/** The student's own door (no login): the token in the path is the whole credential. */
@Controller()
export class StudentLinkPublicController {
  constructor(private readonly links: StudentLinkService) {}

  /** The current or next lesson and its window. */
  @Route(routes.studentLink)
  view(@RouteInput() { params }: In<'studentLink'>, @Ip() ip: string) {
    return this.links.view({ token: params.token, ip });
  }

  /** The lesson whose room is open now; the service reads the name after the rate limit. */
  @Route(routes.studentJoin)
  @HttpCode(200)
  join(
    @Param('token') token: string,
    @Body() body: unknown,
    @Ip() ip: string,
  ): Promise<RoomJoinResult> {
    return this.links.join({ token, ip, body });
  }
}
