import type { CrmSavedView, CrmSavedViewCreate, CrmSavedViews } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmViewsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { toView } from './crm-views.mapper';

interface OneView {
  id: string;
  user: AuthUser;
}

/**
 * Saved views are private (docs/77-crm-contacts-plan «Keys»): every read and write is bound to
 * the caller, so another person's view answers 404 view_not_found. 409 view_name_taken.
 */
@Injectable()
export class CrmViewsService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly repo: CrmViewsRepo,
  ) {}

  async list(user: AuthUser): Promise<CrmSavedViews> {
    const viewer = this.access.viewer(user);
    return { items: (await this.repo.mine(viewer.id)).map(toView) };
  }

  async create(body: CrmSavedViewCreate, user: AuthUser): Promise<CrmSavedView> {
    const viewer = this.access.viewer(user);
    return toView(await this.repo.create({ owner: viewer.id, ...body }));
  }

  async rename({ id, user }: OneView, name: string): Promise<CrmSavedView> {
    const viewer = this.access.viewer(user);
    const found = await this.repo.rename({ id, owner: viewer.id }, name);
    if (found === null) throw notFound('view_not_found');
    return toView(found);
  }

  async remove({ id, user }: OneView): Promise<void> {
    const viewer = this.access.viewer(user);
    if (!(await this.repo.remove({ id, owner: viewer.id }))) throw notFound('view_not_found');
  }
}
