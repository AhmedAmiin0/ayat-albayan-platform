import type { CrmBulkResult, CrmBulkTag } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactWritesRepo, CrmTagsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmBulkCall } from './bulk.types';
import { bulkResult } from './crm-bulk.result';

/**
 * Bulk tag and untag (contacts.edit). Every id is checked in ONE crm_contacts_visible call and
 * the write is one SQL call for all the seen ids (docs/77-crm-contacts-plan «Who sees whom»).
 */
@Injectable()
export class CrmBulkTagsService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly writes: CrmContactWritesRepo,
    private readonly tags: CrmTagsRepo,
  ) {}

  /** An archived or unknown tag is 404 tag_not_found. */
  async tag({ body, user }: CrmBulkCall<CrmBulkTag>): Promise<CrmBulkResult> {
    const viewer = this.access.viewer(user);
    const [split, live] = await Promise.all([
      this.access.split(viewer, body.ids),
      this.tags.live([body.tag_id]),
    ]);
    if (!live.has(body.tag_id)) throw notFound('tag_not_found');
    const ids = split.seen.map((r) => r.contact_id);
    const added = await this.writes.tag({ ids, tag: body.tag_id, by: viewer.id });
    return bulkResult(split, new Set(added), 'already');
  }

  async untag({ body, user }: CrmBulkCall<CrmBulkTag>): Promise<CrmBulkResult> {
    const viewer = this.access.viewer(user);
    const split = await this.access.split(viewer, body.ids);
    const ids = split.seen.map((r) => r.contact_id);
    const removed = await this.writes.untag({ ids, tag: body.tag_id, by: viewer.id });
    return bulkResult(split, new Set(removed), 'already');
  }
}
