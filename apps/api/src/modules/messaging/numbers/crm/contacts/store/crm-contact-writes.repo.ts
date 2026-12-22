import type { CrmHandle } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows, type PgErrorMap } from '@/common/db/errors';
import { conflict } from '@/common/http/errors';
import type { CrmContactCreateWrite, CrmContactsWrite, CrmHandleOwner } from './store.types';

const HANDLE_TAKEN: PgErrorMap = {
  constraints: { contact_handles_channel_handle_key: () => conflict('handle_taken') },
};

interface Handled {
  contact: string;
  handle: CrmHandle;
}
const handleArgs = ({ contact, handle }: Handled) => ({
  p_contact: contact,
  p_channel: handle.channel,
  p_handle: handle.handle,
});

/**
 * The contacts' writes, each through its SQL function (migration 20261229000160), which emits the
 * domain event; nothing here writes guardians, students, teachers or leads.
 */
@Injectable()
export class CrmContactWritesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * A number makes a closed chat row with no message; nothing is sent and no lead is made. The
   * handles are written in the same transaction: one taken meanwhile rolls it all back (409).
   */
  async create(input: CrmContactCreateWrite): Promise<string> {
    return maybe(
      await this.db.rpc('crm_contacts_create', {
        p_name: input.name,
        p_phone: input.phone,
        p_by: input.by,
        p_assignee: input.owner,
        p_handles: [...input.handles],
      }),
      HANDLE_TAKEN,
    );
  }

  /** false when an official record names the contact (it wins) or nothing changed. */
  async rename(input: { id: string; name: string | null; by: string }): Promise<boolean> {
    return maybe(
      await this.db.rpc('crm_contacts_rename', {
        p_contact: input.id,
        p_name: input.name,
        p_by: input.by,
      }),
    );
  }

  async addHandle(h: Handled): Promise<string> {
    return maybe(await this.db.rpc('crm_contacts_add_handle', handleArgs(h)));
  }

  async removeHandle(h: Handled): Promise<boolean> {
    return maybe(await this.db.rpc('crm_contacts_remove_handle', handleArgs(h)));
  }

  /** Who already holds these handles, one read (the create and edit check before writing). */
  async handleOwners(handles: readonly CrmHandle[]): Promise<CrmHandleOwner[]> {
    if (handles.length === 0) return [];
    const found = rows(
      await this.db
        .from('contact_handles')
        .select('contact_id, channel, handle')
        .in(
          'handle',
          handles.map((h) => h.handle),
        )
        .limit(handles.length * 2),
    );
    return found.flatMap((r) => {
      const asked = handles.find((h) => h.channel === r.channel && h.handle === r.handle);
      return asked ? [{ ...asked, contact_id: r.contact_id }] : [];
    });
  }

  /** Whether a contact, a teacher or the academy (its own WhatsApp number) holds this number. */
  async phoneTaken(phone: string): Promise<boolean> {
    const holders = await Promise.all([
      this.db
        .from('contact_identities')
        .select('contact_id')
        .eq('channel', 'whatsapp')
        .eq('external_id', phone)
        .limit(1),
      this.db.from('teachers').select('id').eq('phone_e164', phone).limit(1),
      this.db.from('wa_numbers').select('id').eq('display_phone_e164', phone).limit(1),
    ]);
    return holders.some((found) => rows(found).length > 0);
  }

  /** The contacts the tag was really added to (contact.tag_added once per add). */
  async tag(w: CrmContactsWrite & { tag: string }): Promise<string[]> {
    if (w.ids.length === 0) return [];
    return rows(
      await this.db.rpc('crm_contacts_tag', { p_contacts: [...w.ids], p_tag: w.tag, p_by: w.by }),
    );
  }

  async untag(w: CrmContactsWrite & { tag: string }): Promise<string[]> {
    if (w.ids.length === 0) return [];
    return rows(
      await this.db.rpc('crm_contacts_untag', { p_contacts: [...w.ids], p_tag: w.tag, p_by: w.by }),
    );
  }

  /** `value` null clears; false when nothing changed. */
  async setValue(input: { id: string; field: string; value: string | null; by: string }) {
    return maybe(
      await this.db.rpc('crm_contacts_set_value', {
        p_contact: input.id,
        p_field: input.field,
        p_value: input.value,
        p_by: input.by,
      }),
    );
  }

  /** Every chat of each contact; one id per chat that changed. Never leads.assigned_to. */
  async assign(w: CrmContactsWrite & { to: string | null; onlyUnassigned: boolean }) {
    if (w.ids.length === 0) return new Set<string>();
    const changed = rows(
      await this.db.rpc('crm_contacts_assign', {
        p_contacts: [...w.ids],
        p_assignee: w.to,
        p_by: w.by,
        p_only_unassigned: w.onlyUnassigned,
      }),
    );
    return new Set(changed);
  }

  async merge(input: { kept: string; merged: string; by: string }): Promise<string> {
    return maybe(
      await this.db.rpc('crm_contacts_merge', {
        p_kept: input.kept,
        p_merged: input.merged,
        p_by: input.by,
      }),
    );
  }
}
