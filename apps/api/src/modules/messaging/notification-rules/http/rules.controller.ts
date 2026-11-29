import {
  notificationRuleRoutes as routes,
  type NotificationEntryView,
  type NotificationsOverview,
} from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { asResponse } from '@/common/http/returns';
import { Route } from '@/common/http/route';
import { ZodBody, ZodHeaders, ZodParam } from '@/common/http/zod-inputs';
import {
  CLIENT_HEADER,
  parseClientTag,
  UNTAGGED,
} from '@/common/telemetry/client-usage/client-tag';
import {
  clientHeadersSchema,
  ruleBodySchema,
  type ClientHeaders,
  type RuleBody,
} from '@/modules/messaging/notification-rules/rules-inputs.schemas';
import { RulesService } from '@/modules/messaging/notification-rules/rules.service';
import { RulesWriter } from '@/modules/messaging/notification-rules/store/rules.writer';

/**
 * docs/23 §3: v1 shape without X-AB-Client, v2 with it; 428 before an essential row's off. The
 * write bodies parse without failing: the writer answers 404 for an unknown key, then 422 invalid.
 */
@ApiBearerAuth()
@Controller()
export class RulesController {
  constructor(
    private readonly rules: RulesService,
    private readonly writer: RulesWriter,
  ) {}

  @Route(routes.overview)
  async overview(
    @ZodHeaders(clientHeadersSchema) headers: ClientHeaders,
  ): Promise<NotificationsOverview> {
    const v2 = parseClientTag(headers[CLIENT_HEADER]) !== UNTAGGED;
    return asResponse(routes.overview.response, await this.rules.overview({ v2 }));
  }

  @Route(routes.update)
  async update(
    @ZodParam('key', routes.update.params.shape.key) key: string,
    @ZodBody(ruleBodySchema) parsed: RuleBody,
    @CurrentUser() user: AuthUser,
  ): Promise<NotificationEntryView> {
    return this.rules.entry(await this.writer.applyParsed({ key, parsed, actor: user }));
  }
}
