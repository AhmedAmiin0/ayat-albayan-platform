import { crmContactsCatalogRoutes as routes, type CrmField, type CrmFields } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmFieldsService } from './crm-fields.service';

/** Custom fields (R-LEAD-01); 404 while contacts are off. */
@CrmContactsController()
export class CrmFieldsController {
  constructor(private readonly fields: CrmFieldsService) {}

  @Route(routes.fields)
  list(@CurrentUser() user: AuthUser): Promise<CrmFields> {
    return this.fields.list(user);
  }

  @Route(routes.addField)
  @HttpCode(201)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.addField>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmField> {
    return this.fields.create(body, user);
  }

  @Route(routes.editField)
  edit(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.editField>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmField> {
    return this.fields.edit({ id: params.id, patch: body, user });
  }
}
