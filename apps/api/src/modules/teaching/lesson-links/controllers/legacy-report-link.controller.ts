import { Controller, Ip, Req, Res } from '@nestjs/common';
import { Route } from '@/common/http/route';
import { answerLink, lessonLinkRoutes as routes, type LinkReply } from '@/modules/teaching/lesson-links/http';
import { LegacyReportLinks } from '@/modules/teaching/lesson-links/legacy.service';
import { LessonLinksLimit } from '@/modules/teaching/lesson-links/lesson-links.limit';

const LEGACY_PREFIX = '/report-link/legacy/';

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
