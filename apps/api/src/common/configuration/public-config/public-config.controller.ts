import { publicConfigRoutes as routes, publicCustom, type PublicConfig } from '@ab/settings';
import { Controller, Header } from '@nestjs/common';
import { CustomConfigService } from '@/common/configuration/custom-config/custom-config.service';
import { Route } from '@/common/http/route';
import { SettingsService } from '@/common/settings/settings.service';

/**
 * Staff app builds before 0.9.0 open the teacher meetings page only while one of these retired
 * switches is on; the meetings.* permission keys took over (docs/72 Part 7 item 8) and the API
 * still enforces them. Keep these until no phone runs such a build.
 */
const OLD_STAFF_APP_SWITCHES = {
  teacher_internal_meetings_enabled: true,
  teacher_scheduled_meetings_enabled: true,
};

/**
 * GET /settings/public (no login): the registry's `public: true` settings — classroom join window,
 * makeup window, upload limit, the academy's WhatsApp, contact, consent notice — plus `custom`, the
 * custom entries an admin flagged public (readable by anyone). For the web, the mobile app and the
 * public pages. Browsers may keep it a minute. The answer is not passed through the route's schema:
 * that schema is the apps' lenient read, which fills defaults (docs/36 Z-5).
 */
@Controller()
export class PublicConfigController {
  constructor(
    private readonly settings: SettingsService,
    private readonly custom: CustomConfigService,
  ) {}

  @Route(routes.get)
  @Header('Cache-Control', 'public, max-age=60')
  async get(): Promise<PublicConfig> {
    return {
      ...OLD_STAFF_APP_SWITCHES,
      ...(await this.settings.publicView()),
      custom: publicCustom(await this.custom.publicRows()),
    };
  }
}
