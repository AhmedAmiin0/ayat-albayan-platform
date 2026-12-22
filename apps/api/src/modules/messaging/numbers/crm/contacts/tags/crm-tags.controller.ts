import { crmContactsCatalogRoutes as routes, type CrmTag, type CrmTags } from '@ab/shared';
import { HttpCode } from '@nestjs/common';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { CrmContactsController } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmTagsService } from './crm-tags.service';

/** Tags (R-LEAD-01); 404 while contacts are off. */
@CrmContactsController()
export class CrmTagsController {
  constructor(private readonly tags: CrmTagsService) {}

  @Route(routes.tags)
  list(@CurrentUser() user: AuthUser): Promise<CrmTags> {
    return this.tags.list(user);
  }

  @Route(routes.addTag)
  @HttpCode(201)
  create(
    @RouteInput() { body }: RouteInputOf<typeof routes.addTag>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmTag> {
    return this.tags.create(body, user);
  }

  @Route(routes.editTag)
  edit(
    @RouteInput() { params, body }: RouteInputOf<typeof routes.editTag>,
    @CurrentUser() user: AuthUser,
  ): Promise<CrmTag> {
    return this.tags.edit({ id: params.id, patch: body, user });
  }
}
