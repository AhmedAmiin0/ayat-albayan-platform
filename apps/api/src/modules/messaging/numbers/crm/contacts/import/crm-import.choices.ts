import type { CrmImportSettings } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { badRequest, notFound } from '@/common/http/errors';
import {
  CrmContactsRepo,
  CrmFieldsRepo,
  CrmTagsRepo,
} from '@/modules/messaging/numbers/crm/contacts/store';

const ownerOf = (s: CrmImportSettings): string[] =>
  s.owner.kind === 'profile' ? [s.owner.profile_id] : [];
const fieldIdsOf = (s: CrmImportSettings): string[] =>
  s.mapping.flatMap((m) => (m.kind === 'field' ? [m.field_id] : []));

/**
 * The wizard's choices, checked before the preview (contacts.import is the only key they need):
 * the tag for everyone exists (404 tag_not_found), the owner is an enabled admin or salesperson
 * (400 invalid_assignee) and every mapped field is live (404 field_not_found).
 */
@Injectable()
export class CrmImportChoices {
  constructor(
    private readonly people: CrmContactsRepo,
    private readonly tags: CrmTagsRepo,
    private readonly fields: CrmFieldsRepo,
  ) {}

  async assert(s: CrmImportSettings): Promise<void> {
    const tagIds = s.tag_id === null ? [] : [s.tag_id];
    const [tags, owners, fields] = await Promise.all([
      this.tags.live(tagIds),
      this.people.owners(ownerOf(s)),
      this.fields.all(),
    ]);
    const live = new Set(fields.filter((f) => f.archived_at === null).map((f) => f.id));
    if (tagIds.some((t) => !tags.has(t))) throw notFound('tag_not_found');
    if (ownerOf(s).some((o) => !owners.has(o))) throw badRequest('invalid_assignee');
    if (fieldIdsOf(s).some((f) => !live.has(f))) throw notFound('field_not_found');
  }
}
