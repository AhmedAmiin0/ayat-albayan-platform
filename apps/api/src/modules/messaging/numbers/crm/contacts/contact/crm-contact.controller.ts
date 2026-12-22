import {
  crmContactsReadRoutes as reads,
  crmContactsWriteRoutes as writes,
  type CrmContactDetail,
} from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import {
  CrmContactsAccess,
  CrmContactsController,
} from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactDetailReader } from './crm-contact-detail.reader';
import { CrmContactValuesService } from './crm-contact-values.service';
import { CrmContactWritesService } from './crm-contact-writes.service';

/** One contact: read, create, edit, tag and its field values (R-LEAD-01, R-MSG-04). */
@CrmContactsController()
export class CrmContactController {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly reader: CrmContactDetailReader,
    private readonly writes: CrmContactWritesService,
    private readonly values: CrmContactValuesService,
  ) {}

  @Route(reads.one)
  one(
    @RouteInput() { params }: RouteInputOf<typeof reads.one>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmContactDetail> {
    return this.reader.detail(this.access.viewer(user), params.id);
  }

  @Route(writes.create)
  @HttpCode(201)
  create(
    @RouteInput() { body }: RouteInputOf<typeof writes.create>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmContactDetail> {
    return this.writes.create(body, user);
  }

  @Route(writes.edit)
  edit(
    @RouteInput() { params, body }: RouteInputOf<typeof writes.edit>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmContactDetail> {
    return this.writes.edit({ id: params.id, body, user });
  }

  @Route(writes.tag)
  @HttpCode(204)
  tag(
    @RouteInput() { params }: RouteInputOf<typeof writes.tag>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.values.tag({ ...params, user });
  }

  @Route(writes.untag)
  @HttpCode(204)
  untag(
    @RouteInput() { params }: RouteInputOf<typeof writes.untag>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.values.untag({ ...params, user });
  }

  @Route(writes.value)
  @HttpCode(204)
  value(
    @RouteInput() { params, body }: RouteInputOf<typeof writes.value>,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.values.value({ ...params, value: body.value, user });
  }
}
