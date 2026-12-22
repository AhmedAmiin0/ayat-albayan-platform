import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type { CrmContactChatRecord, CrmContactNoteRecord } from './store.types';

/** A contact has a few chats; the detail shows the latest notes only. */
const CHATS_MAX = 20;
const NOTES_MAX = 50;
const PARTS_MAX = 200;

/** One contact's parts for the detail, and the phones of many for a bulk «add to a list». */
@Injectable()
export class CrmContactPartsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Each contact's WhatsApp numbers (its chats' phones), one read for all of them. */
  async phones(contactIds: readonly string[]): Promise<Map<string, string[]>> {
    if (contactIds.length === 0) return new Map();
    const found = rows(
      await this.db
        .from('contact_identities')
        .select('contact_id, external_id')
        .in('contact_id', [...contactIds])
        .eq('channel', 'whatsapp')
        .order('created_at')
        .limit(contactIds.length * 10),
    );
    const out = new Map<string, string[]>();
    for (const r of found) out.set(r.contact_id, [...(out.get(r.contact_id) ?? []), r.external_id]);
    return out;
  }

  async handles(contactId: string) {
    return rows(
      await this.db
        .from('contact_handles')
        .select('channel, handle')
        .eq('contact_id', contactId)
        .order('created_at')
        .limit(PARTS_MAX),
    );
  }

  /** Its tags that are not archived: an archived tag is hidden, never removed. */
  async tagIds(contactId: string): Promise<string[]> {
    const found = rows(
      await this.db
        .from('contact_tags')
        .select('tag_id, tags!inner(archived_at)')
        .eq('contact_id', contactId)
        .is('tags.archived_at', null)
        .limit(PARTS_MAX),
    );
    return found.map((r) => r.tag_id);
  }

  async values(contactId: string): Promise<{ field_id: string; value: string }[]> {
    return rows(
      await this.db
        .from('contact_field_values')
        .select('field_id, value')
        .eq('contact_id', contactId)
        .limit(PARTS_MAX),
    );
  }

  async chats(contactId: string): Promise<CrmContactChatRecord[]> {
    return rows(
      await this.db
        .from('conversations')
        .select('id, channel, external_id, status, assignee_id')
        .eq('contact_id', contactId)
        .order('updated_at', { ascending: false })
        .limit(CHATS_MAX),
    );
  }

  /** The chats' internal notes, newest first and bounded. */
  async notes(chatIds: readonly string[]): Promise<CrmContactNoteRecord[]> {
    if (chatIds.length === 0) return [];
    return rows(
      await this.db
        .from('conversation_notes')
        .select('id, body, author_id, created_at')
        .in('conversation_id', [...chatIds])
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(NOTES_MAX),
    );
  }

  /** Of these contacts, those with a chat someone other than `profile` owns. */
  async ownedByOthers(input: { ids: readonly string[]; profile: string }): Promise<Set<string>> {
    if (input.ids.length === 0) return new Set();
    const found = rows(
      await this.db
        .from('conversations')
        .select('contact_id')
        .in('contact_id', [...input.ids])
        .neq('assignee_id', input.profile)
        .limit(input.ids.length * CHATS_MAX),
    );
    return new Set(found.flatMap((r) => r.contact_id ?? []));
  }
}
