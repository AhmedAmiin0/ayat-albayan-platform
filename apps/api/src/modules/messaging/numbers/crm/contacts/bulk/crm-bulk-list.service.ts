import type { CrmBulkList, CrmBulkResult } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { assertListsUser, ChatListsRepo } from '@/modules/messaging/chat-lists';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactPartsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmBulkCall } from './bulk.types';
import { bulkResult } from './crm-bulk.result';

/**
 * «Add to a chat list» through today's chat-lists rules (docs/22): staff with inbox.read and
 * inbox.lists only (403 lists_forbidden), 404 list_not_found. A contact's chats are its WhatsApp
 * numbers; one without a number is skipped no_chat. One write for every number.
 */
@Injectable()
export class CrmBulkListService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly parts: CrmContactPartsRepo,
    private readonly lists: ChatListsRepo,
  ) {}

  async list({ body, user }: CrmBulkCall<CrmBulkList>): Promise<CrmBulkResult> {
    assertListsUser(user);
    const viewer = this.access.viewer(user);
    const [split, list] = await Promise.all([
      this.access.split(viewer, body.ids),
      this.lists.one(body.list_id),
    ]);
    if (list === null) throw notFound('list_not_found');
    const phones = await this.parts.phones(split.seen.map((r) => r.contact_id));
    await this.addAll({ listId: list.id, phones: [...phones.values()].flat(), by: viewer.id });
    return bulkResult(split, new Set(phones.keys()), 'no_chat');
  }

  /** The list deleted meanwhile is 404 too. */
  private async addAll(input: { listId: string; phones: string[]; by: string }): Promise<void> {
    if (input.phones.length === 0) return;
    if ((await this.lists.addMany(input)) === 'gone') throw notFound('list_not_found');
  }
}
