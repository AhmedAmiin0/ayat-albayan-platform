import {
  crmInboxReadRoutes as reads,
  crmInboxWriteRoutes as writes,
  type CrmInboxConversation,
  type CrmInboxState,
} from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest } from '@/common/http/errors';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmInboxController } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxStateService } from './crm-inbox-state.service';

const invalidPhone = () => badRequest('invalid_phone');

/** One chat's owner and status (R-LEAD-02, R-NFR-03); 404 while the inbox is off. */
@CrmInboxController()
export class CrmInboxStateController {
  constructor(private readonly chats: CrmInboxStateService) {}

  /** Under /threads, so TeacherRefInterceptor reads a teacher's ref and refuses a foreign one. */
  @Route(reads.conversation)
  conversation(
    @RouteInput({ badParam: invalidPhone }) { params }: RouteInputOf<typeof reads.conversation>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxConversation> {
    return this.chats.conversation({ phone: params.phone, user });
  }

  @Route(reads.state)
  state(
    @RouteInput() { params, query }: RouteInputOf<typeof reads.state>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxState> {
    return this.chats.state({ id: params.id, user, ...(query.as ? { as: query.as } : {}) });
  }

  @Route(writes.claim)
  @HttpCode(200)
  claim(
    @RouteInput() { params }: RouteInputOf<typeof writes.claim>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxState> {
    return this.chats.claim({ id: params.id, user, body: undefined });
  }

  @Route(writes.assign)
  @HttpCode(200)
  assign(
    @RouteInput() { params, body }: RouteInputOf<typeof writes.assign>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxState> {
    return this.chats.assign({ id: params.id, user, body });
  }

  @Route(writes.status)
  @HttpCode(200)
  status(
    @RouteInput() { params, body }: RouteInputOf<typeof writes.status>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxState> {
    return this.chats.status({ id: params.id, user, body });
  }
}
