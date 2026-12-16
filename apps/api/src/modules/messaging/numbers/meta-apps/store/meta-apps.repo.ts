import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { MetaAppInsert, MetaAppPatch, MetaAppRow, NumberLink } from './store.types';

const COLUMNS =
  'id, label, business_id, app_id, api_version, enabled, created_at, updated_at, updated_by';
const LINK_COLUMNS = 'id, label, enabled, phone_number_id, meta_app_id';

const IN_USE = { codes: { '23503': () => new ConflictException({ message: 'meta_app_in_use' }) } };

/** public.wa_meta_apps (migration 20261217000100): the rows only; secrets are the secrets repo. */
@Injectable()
export class MetaAppsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async all(): Promise<MetaAppRow[]> {
    return rows(await this.db.from('wa_meta_apps').select(COLUMNS).order('label').order('id'));
  }

  async byId(id: string): Promise<MetaAppRow | null> {
    return maybe(await this.db.from('wa_meta_apps').select(COLUMNS).eq('id', id).maybeSingle());
  }

  async insert(input: { row: MetaAppInsert; actorId: string }): Promise<MetaAppRow> {
    const row = { ...input.row, updated_by: input.actorId };
    return maybe(await this.db.from('wa_meta_apps').insert(row).select(COLUMNS).single());
  }

  /** null = no such app. */
  async update(
    id: string,
    input: { patch: MetaAppPatch; actorId: string },
  ): Promise<MetaAppRow | null> {
    const patch = { ...input.patch, updated_by: input.actorId };
    const q = this.db.from('wa_meta_apps').update(patch).eq('id', id);
    return maybe(await q.select(COLUMNS).maybeSingle());
  }

  /** false = missing. Its Vault entries go in the same call; a linked number is 409. */
  async remove(id: string): Promise<boolean> {
    return maybe(await this.db.rpc('wa_meta_app_delete', { p_id: id }), IN_USE);
  }

  /** Every number's link (a handful of rows: the academy's own numbers). */
  async numbers(): Promise<NumberLink[]> {
    return rows(await this.db.from('wa_numbers').select(LINK_COLUMNS).order('created_at'));
  }

  async linked(appId: string): Promise<NumberLink[]> {
    const q = this.db.from('wa_numbers').select(LINK_COLUMNS).eq('meta_app_id', appId);
    return rows(await q.order('created_at'));
  }
}
