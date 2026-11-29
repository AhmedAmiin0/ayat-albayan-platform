import { Controller, Ip, Res } from '@nestjs/common';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import {
  answerLink,
  lessonLinkRoutes as routes,
  type LinkReply,
} from '@/modules/teaching/lesson-links/http';
import { TeacherJoin } from '@/modules/teaching/lesson-links/join.service';
import { LessonLinksLimit } from '@/modules/teaching/lesson-links/lesson-links.limit';

/** Signed expiring token for one lesson redirects to its room; invalid shows an error page. */
@Controller()
export class TeacherJoinController {
  constructor(
    private readonly join: TeacherJoin,
    private readonly limit: LessonLinksLimit,
  ) {}

  @Route(routes.join)
  async go(
    @RouteInput() { params }: RouteInputOf<typeof routes.join>,
    @Ip() ip: string,
    @Res({ passthrough: true }) res: LinkReply,
  ): Promise<string> {
    await this.limit.check('join', { ip, link: params.token });
    return answerLink(res, await this.join.target(params.token, new Date()));
  }
}
