import { crmAnswerManageRoutes as manage, type CrmAnswerSettings } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';
import { AnswersSettingsService } from './answers-settings.service';

@ApiBearerAuth()
@CrmSection('ai')
@Controller()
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
