import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type {
  CrmContactCountsRow,
  CrmContactPageAsk,
  CrmContactPageRow,
  CrmContactRecord,
  CrmStudentRecord,
  CrmVisibleRow,
} from './store.types';

const CONTACT = 'id, display_name, lead_id, guardian_id, teacher_id';
const STUDENTS_MAX = 50;
const OWNER_ROLES = ['admin', 'sales'] as const;
const PEOPLE_MAX = 500;

/** The contacts' reads (migration 20261229000150): service-role RPCs and bounded selects. */
@Injectable()
export class CrmContactsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The one visibility rule: which of `ids` this viewer may see (null = every one). */
  async visible(viewer: string, ids: readonly string[] | null): Promise<CrmVisibleRow[]> {
    if (ids?.length === 0) return [];
    return rows(
      await this.db.rpc('crm_contacts_visible', {
        p_viewer: viewer,
        p_ids: ids === null ? null : [...new Set(ids)],
      }),
    );
  }

  async page(ask: CrmContactPageAsk): Promise<CrmContactPageRow[]> {
    return rows(
      await this.db.rpc('crm_contacts_page', {
        p_viewer: ask.viewer,
        p_view: ask.view,
        p_search: ask.search,
        p_tag: ask.tag,
        p_channel: ask.channel,
        p_stage: ask.stage,
        p_owner: ask.owner,
        p_field: ask.field,
        p_field_value: ask.value,
        p_digits: ask.digits,
        p_after_at: ask.after?.at ?? null,
        p_after_id: ask.after?.id ?? null,
        p_limit: ask.limit,
      }),
    );
  }

  async counts(viewer: string): Promise<CrmContactCountsRow | null> {
    return rows(await this.db.rpc('crm_contacts_counts', { p_viewer: viewer }))[0] ?? null;
  }

  async contact(id: string): Promise<CrmContactRecord | null> {
    return maybe(
      await this.db
        .from('contacts')
        .select(CONTACT)
        .eq('id', id)
        .is('emptied_at', null)
        .maybeSingle(),
    );
  }

  /** A family's students, oldest first: the stage, the code and the links to their pages. */
  async students(guardianId: string | null): Promise<CrmStudentRecord[]> {
    if (guardianId === null) return [];
    return rows(
      await this.db
        .from('students')
        .select('id, status, code, created_at')
        .eq('guardian_id', guardianId)
        .order('created_at')
        .limit(STUDENTS_MAX),
    );
  }

  async leadStatus(leadId: string | null): Promise<string | null> {
    if (leadId === null) return null;
    const row = maybe(await this.db.from('leads').select('status').eq('id', leadId).maybeSingle());
    return row?.status ?? null;
  }

  /** Profile names by id, one read. */
  async names(ids: readonly (string | null)[]): Promise<Map<string, string>> {
    const found = await this.profiles(
      ids.flatMap((id) => (id === null ? [] : [id])),
      false,
    );
    return new Map(found.map((p) => [p.id, p.full_name]));
  }

  /** The enabled admins and salespeople among `ids`: who may own a contact. */
  async owners(ids: readonly string[]): Promise<Set<string>> {
    return new Set((await this.profiles(ids, true)).map((p) => p.id));
  }

  /** Every enabled admin and salesperson by name (who may own a contact), bounded. */
  async people(): Promise<{ id: string; full_name: string }[]> {
    return rows(
      await this.db
        .from('profiles')
        .select('id, full_name')
        .in('role', OWNER_ROLES)
        .is('disabled_at', null)
        .order('full_name')
        .order('id')
        .limit(PEOPLE_MAX),
    );
  }

  private async profiles(ids: readonly string[], ownersOnly: boolean) {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return [];
    const all = this.db.from('profiles').select('id, full_name').in('id', unique);
    const scoped = ownersOnly ? all.in('role', OWNER_ROLES).is('disabled_at', null) : all;
    return rows(await scoped.limit(unique.length));
  }
}
