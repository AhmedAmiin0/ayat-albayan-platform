import {
  crmInboxReadRoutes as reads,
  crmInboxWriteRoutes as writes,
  type CrmInboxNote,
  type CrmInboxNotes,
} from '@ab/shared';
import { Controller, HttpCode, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmSection } from '@/modules/messaging/numbers/crm/gate';
import { PreviewReadOnlyGuard } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmNotesService } from './crm-notes.service';

/** A chat's internal notes (R-LEAD-02, R-TCH-03); 404 while the inbox is off. */
@ApiBearerAuth()
@UseGuards(PreviewReadOnlyGuard)
@Controller()
export class CrmNotesController {
  constructor(private readonly notes: CrmNotesService) {}

  @Route(reads.notes)
  @CrmSection('inbox')
  list(
    @RouteInput() { params, query }: RouteInputOf<typeof reads.notes>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxNotes> {
    return this.notes.list({ id: params.id, user, ...(query.as ? { as: query.as } : {}) });
  }

  @Route(writes.addNote)
  @CrmSection('inbox')
  @HttpCode(201)
  add(
    @RouteInput() { params, body }: RouteInputOf<typeof writes.addNote>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxNote> {
    return this.notes.add({ id: params.id, user, body });
  }
}
