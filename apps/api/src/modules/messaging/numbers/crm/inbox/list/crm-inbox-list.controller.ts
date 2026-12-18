import { crmInboxReadRoutes as reads, type CrmInboxPage, type CrmInboxTeam } from '@ab/shared';
import { Controller, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';
import { PreviewReadOnlyGuard } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxListService } from './crm-inbox-list.service';

/** The gated inbox list and team strip (R-LEAD-02, R-MSG-05); 404 while the inbox is off. */
@ApiBearerAuth()
@UseGuards(PreviewReadOnlyGuard)
@Controller()
export class CrmInboxListController {
  constructor(private readonly lists: CrmInboxListService) {}

  @Route(reads.list)
  @CrmSection('inbox')
  list(
    @RouteInput() { query }: RouteInputOf<typeof reads.list>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxPage> {
    return this.lists.list(query, user);
  }

  @Route(reads.team)
  @CrmSection('inbox')
  team(): Promise<CrmInboxTeam> {
    return this.lists.team();
  }
}
