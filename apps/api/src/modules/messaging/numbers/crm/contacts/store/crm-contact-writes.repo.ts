import type { CrmHandle } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { CrmContactCreateWrite, CrmContactsWrite, CrmHandleOwner } from './store.types';

interface Handled {
  contact: string;
  handle: CrmHandle;
}

/**
 * The contacts' writes, each through its SQL function (migration 20261229000160), which emits the
 * domain event; nothing here writes guardians, students, teachers or leads.
 */
@Injectable()
export class CrmContactWritesRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** A number makes a closed chat row with no message; nothing is sent and no lead is made. */
  async create(input: CrmContactCreateWrite): Promise<string> {
    return maybe(
      await this.db.rpc('crm_contacts_create', {
        p_name: input.name,
        p_phone: input.phone,
        p_by: input.by,
        p_assignee: input.owner,
      }),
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

  async addHandle({ contact, handle }: Handled): Promise<string> {
    return maybe(
      await this.db.rpc('crm_contacts_add_handle', {
        p_contact: contact,
        p_channel: handle.channel,
        p_handle: handle.handle,
      }),
    );
  }

  async removeHandle({ contact, handle }: Handled): Promise<boolean> {
    return maybe(
      await this.db.rpc('crm_contacts_remove_handle', {
        p_contact: contact,
        p_channel: handle.channel,
        p_handle: handle.handle,
      }),
    );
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

  /** The contact that already holds this number, if any. */
  async phoneOwner(phone: string): Promise<string | null> {
    const row = maybe(
      await this.db
        .from('contact_identities')
        .select('contact_id')
        .eq('channel', 'whatsapp')
        .eq('external_id', phone)
        .maybeSingle(),
    );
    return row?.contact_id ?? null;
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
