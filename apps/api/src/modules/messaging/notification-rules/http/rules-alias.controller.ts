import { notificationRuleRoutes as routes, type NotificationEntryView } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route } from '@/common/http/route';
import { ZodBody, ZodParam } from '@/common/http/zod-inputs';
import {
  ruleBodySchema,
  type RuleBody,
} from '@/modules/messaging/notification-rules/rules-inputs.schemas';
import { RulesService } from '@/modules/messaging/notification-rules/rules.service';
import { RulesWriter } from '@/modules/messaging/notification-rules/store/rules.writer';

/** docs/26b m7: the same write under PATCH /admin/communications/notifications/:key. */
@ApiBearerAuth()
@Controller()
export class RulesAliasController {
  constructor(
    private readonly rules: RulesService,
    private readonly writer: RulesWriter,
  ) {}

  @Route(routes.updateAlias)
  async update(
    @ZodParam('key', routes.updateAlias.params.shape.key) key: string,
    @ZodBody(ruleBodySchema) parsed: RuleBody,
    @CurrentUser() user: AuthUser,
  ): Promise<NotificationEntryView> {
    return this.rules.entry(await this.writer.applyParsed({ key, parsed, actor: user }));
  }
}
