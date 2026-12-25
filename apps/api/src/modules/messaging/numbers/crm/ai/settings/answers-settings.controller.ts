import { crmAnswerManageRoutes as manage, type CrmAnswerSettings } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { AnswersController } from '@/modules/messaging/numbers/crm/ai/section';
import { AnswersSettingsService } from './answers-settings.service';

@AnswersController()
export class AnswersSettingsController {
  constructor(private readonly settings: AnswersSettingsService) {}

  @Route(manage.settings)
  view(): Promise<CrmAnswerSettings> {
    return this.settings.view();
  }

  @Route(manage.saveSettings)
  save(
    @RouteInput() { body }: RouteInputOf<typeof manage.saveSettings>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmAnswerSettings> {
    return this.settings.save(body, user.id);
  }
}
