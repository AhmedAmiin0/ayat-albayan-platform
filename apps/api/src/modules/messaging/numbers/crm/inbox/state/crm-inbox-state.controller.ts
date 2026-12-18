import {
  crmInboxReadRoutes as reads,
  crmInboxWriteRoutes as writes,
  type CrmInboxState,
} from '@ab/shared';
import { Controller, HttpCode, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';
import { PreviewReadOnlyGuard } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxStateService } from './crm-inbox-state.service';

/** One chat's owner and status (R-LEAD-02, R-NFR-03); 404 while the inbox is off. */
@ApiBearerAuth()
@UseGuards(PreviewReadOnlyGuard)
@Controller()
export class CrmInboxStateController {
  constructor(private readonly chats: CrmInboxStateService) {}

  @Route(reads.state)
  @CrmSection('inbox')
  state(
    @RouteInput() { params, query }: RouteInputOf<typeof reads.state>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxState> {
    return this.chats.state({ id: params.id, user, ...(query.as ? { as: query.as } : {}) });
  }

  @Route(writes.claim)
  @CrmSection('inbox')
  @HttpCode(200)
  claim(
    @RouteInput() { params }: RouteInputOf<typeof writes.claim>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxState> {
    return this.chats.claim({ id: params.id, user, body: undefined });
  }

  @Route(writes.assign)
  @CrmSection('inbox')
  @HttpCode(200)
  assign(
    @RouteInput() { params, body }: RouteInputOf<typeof writes.assign>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxState> {
    return this.chats.assign({ id: params.id, user, body });
  }

  @Route(writes.status)
  @CrmSection('inbox')
  @HttpCode(200)
  status(
    @RouteInput() { params, body }: RouteInputOf<typeof writes.status>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxState> {
    return this.chats.status({ id: params.id, user, body });
  }
}
