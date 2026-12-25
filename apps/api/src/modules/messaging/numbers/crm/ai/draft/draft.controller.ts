import {
  crmAnswerInboxRoutes as inbox,
  crmAnswerManageRoutes as manage,
  type CrmAnswerReply,
} from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';
import { DraftService } from './draft.service';
import { AnswerStateService } from './state.service';
import { TryService } from './try.service';

/** Drafts for the inbox and the admin's trial; 404 while the «ai» section is off. */
@ApiBearerAuth()
@CrmSection('ai')
@Controller()
export class DraftController {
  constructor(
    private readonly drafts: DraftService,
    private readonly trials: TryService,
    private readonly states: AnswerStateService,
  ) {}

  @Route(inbox.draft)
  @HttpCode(200)
  draft(
    @RouteInput() { body }: RouteInputOf<typeof inbox.draft>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmAnswerReply> {
    return this.drafts.draft(user, body);
  }

  @Route(inbox.state)
  @HttpCode(204)
  state(
    @RouteInput() { params, body }: RouteInputOf<typeof inbox.state>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.states.set(user, params.id, body);
  }

  @Route(manage.try)
  @HttpCode(200)
  try(
    @RouteInput() { body }: RouteInputOf<typeof manage.try>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmAnswerReply> {
    return this.trials.try(user, body);
  }
}
