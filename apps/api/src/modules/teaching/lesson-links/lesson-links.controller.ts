import { teacherJoinRoutes, type TeacherJoinTarget } from '@ab/shared';
import { Controller, Ip, Req, Res } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { answerLink, lessonLinkRoutes as routes, type LinkReply } from './http';
import { TeacherJoin } from './join.service';
import { LegacyReportLinks } from './legacy.service';
import { LessonLinksLimit } from './lesson-links.limit';
import { RoomOpening } from './targets';

const LEGACY_PREFIX = '/report-link/legacy/';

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

/** The Meet button's signed token redirects to the lesson's stored link; invalid: error page. */
@Controller()
export class TeacherMeetController {
  constructor(
    private readonly join: TeacherJoin,
    private readonly limit: LessonLinksLimit,
  ) {}

  @Route(routes.meet)
  async go(
    @RouteInput() { params }: RouteInputOf<typeof routes.meet>,
    @Ip() ip: string,
    @Res({ passthrough: true }) res: LinkReply,
  ): Promise<string> {
    await this.limit.check('meet', { ip, link: params.token });
    return answerLink(res, await this.join.meet(params.token, new Date()));
  }
}

/**
 * The staff app opened with a join link: where the lesson is held, for the teacher the token names
 * only, or when its room opens. Unknown, expired, foreign and gone are one 404, so the answer tells
 * nothing more.
 */
@Controller()
export class TeacherJoinLinkController {
  constructor(
    private readonly join: TeacherJoin,
    private readonly opening: RoomOpening,
  ) {}

  @Route(teacherJoinRoutes.target)
  async target(
    @RouteInput() { params }: RouteInputOf<typeof teacherJoinRoutes.target>,
    @CurrentUser() user: AuthUser,
  ): Promise<TeacherJoinTarget> {
    const now = new Date();
    const target = await this.join.forTeacher({ token: params.token, profileId: user.id }, now);
    if (!target) throw notFound('join_link_not_found');
    return this.opening.onTime(target, { now, isTest: user.isTest === true });
  }
}

/**
 * GET /report-link/legacy/* (no login): the old Vercel report redirector forwards
 * every /r/<path> here; one lesson's no-login report page, or the «invalid link» page.
 */
@Controller()
export class LegacyReportLinkController {
  constructor(
    private readonly legacy: LegacyReportLinks,
    private readonly limit: LessonLinksLimit,
  ) {}

  /** The raw path (Fastify's wildcard is decoded once already: the parser decodes it itself). */
  @Route(routes.legacyReport)
  async go(
    @Req() req: { url: string },
    @Ip() ip: string,
    @Res({ passthrough: true }) res: LinkReply,
  ): Promise<string> {
    const path = req.url.startsWith(LEGACY_PREFIX) ? req.url.slice(LEGACY_PREFIX.length) : '';
    await this.limit.check('legacy', { ip, link: path.slice(0, 400) });
    return answerLink(res, await this.legacy.target(path, new Date()));
  }
}
