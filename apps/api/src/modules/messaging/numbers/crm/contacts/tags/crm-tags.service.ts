import type { CrmTag, CrmTagCreate, CrmTagPatch, CrmTags } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmTagsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { tagUpdateOf, toTag } from './crm-tags.mapper';

/**
 * The academy's tags (docs/77-crm-contacts-plan «Keys»: tags.manage writes, contacts.read
 * reads). 409 tag_name_taken ignoring case and spaces; archiving hides a tag from the pickers
 * and the list and never removes it from a contact.
 */
@Injectable()
export class CrmTagsService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly repo: CrmTagsRepo,
  ) {}

  async list(user: AuthUser): Promise<CrmTags> {
    this.access.viewer(user);
    return { items: (await this.repo.all()).map(toTag) };
  }

  async create(body: CrmTagCreate, user: AuthUser): Promise<CrmTag> {
    const viewer = this.access.viewer(user);
    return toTag(await this.repo.create({ ...body, by: viewer.id }));
  }

  async edit(input: { id: string; patch: Partial<CrmTagPatch>; user: AuthUser }): Promise<CrmTag> {
    this.access.viewer(input.user);
    const update = tagUpdateOf(input.patch, new Date().toISOString());
    const empty = Object.keys(update).length === 0;
    const found = empty ? await this.repo.one(input.id) : await this.repo.update(input.id, update);
    if (found === null) throw notFound('tag_not_found');
    return toTag(found);
  }
}
