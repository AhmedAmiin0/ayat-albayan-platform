import { crmInboxWriteRoutes as writes, type CrmInboxAvailability } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmInboxController } from '@/modules/messaging/numbers/crm/inbox/access';
import { CrmInboxMarksService } from './crm-inbox-marks.service';

/** Read marks, «viewing now» and availability (R-MSG-05); 404 while the inbox is off. */
@CrmInboxController()
export class CrmInboxMarksController {
  constructor(private readonly marks: CrmInboxMarksService) {}

  @Route(writes.read)
  @HttpCode(204)
  read(
    @RouteInput() { params }: RouteInputOf<typeof writes.read>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.marks.read({ id: params.id, user });
  }

  @Route(writes.viewing)
  @HttpCode(204)
  viewing(
    @RouteInput() { params }: RouteInputOf<typeof writes.viewing>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.marks.viewing({ id: params.id, user });
  }

  @Route(writes.availability)
  availability(
    @RouteInput() { body }: RouteInputOf<typeof writes.availability>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmInboxAvailability> {
    return this.marks.availability(user, body);
  }
}
