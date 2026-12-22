import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type {
  CrmChatRow,
  CrmLastMessage,
  CrmPageAsk,
  CrmPageRow,
  CrmQueueRow,
  CrmTeamRow,
} from './store.types';

const STAFF_ROLES = ['admin', 'sales', 'teacher'] as const;
const PLAIN: CrmLastMessage = { last_payload: null, last_deleted: false };

/** The gated inbox's reads (migrations 20261227000130, 140): service-role RPCs and names. */
@Injectable()
export class CrmInboxRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(ask: CrmPageAsk): Promise<CrmPageRow[]> {
    return rows(
      await this.db.rpc('crm_inbox_page', {
        p_viewer: ask.viewer,
        p_tab: ask.tab,
        p_status: ask.status,
        p_assignee: ask.assignee,
        p_channel: ask.channel,
        p_as_role: ask.asRole,
        p_hide: [...ask.hide],
        p_after_at: ask.after?.at ?? null,
        p_after_phone: ask.after?.phone ?? null,
        p_limit: ask.limit,
      }),
    );
  }

  async team(): Promise<CrmTeamRow[]> {
    return rows(await this.db.rpc('crm_inbox_team'));
  }

  async queue(): Promise<CrmQueueRow | null> {
    return rows(await this.db.rpc('crm_inbox_queue'))[0] ?? null;
  }

  /** Which of `profiles` may see the chat, by crm_inbox_page's rules (`asRole`: a preview). */
  async seers(input: { id: string; profiles: readonly string[]; asRole: string | null }) {
    const found = rows(
      await this.db.rpc('crm_inbox_seers', {
        p_conversation: input.id,
        p_profiles: [...input.profiles],
        p_as_role: input.asRole,
      }),
    );
    return new Set(found);
  }

  /** A cursor's chat: its phone, the page's keyset column. */
  async phoneOf(id: string): Promise<string | null> {
    const row = maybe(
      await this.db
        .from('conversations')
        .select('external_id')
        .eq('id', id)
        .eq('channel', 'whatsapp')
        .maybeSingle(),
    );
    return row?.external_id ?? null;
  }

  /** Profile names by id, one read. */
  async names(ids: readonly string[]): Promise<Map<string, string>> {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return new Map();
    const found = rows(
      await this.db.from('profiles').select('id, full_name').in('id', unique).limit(unique.length),
    );
    return new Map(found.map((p) => [p.id, p.full_name]));
  }

  /**
   * v_threads' name and last message by phone (a display_name null: unknown number), then those
   * last messages by id: a deleted one keeps its body in the view.
   */
  async chats(phones: readonly string[]): Promise<Map<string, CrmChatRow>> {
    if (phones.length === 0) return new Map();
    const found = rows(
      await this.db
        .from('v_threads')
        .select(
          'phone_e164, display_name, last_body, last_direction, last_media_mime, last_template_key, last_message_id',
        )
        .in('phone_e164', [...phones])
        .limit(phones.length),
    );
    const last = await this.lastMessages(found.flatMap((c) => c.last_message_id ?? []));
    return new Map(
      found.flatMap(({ phone_e164, last_message_id, ...chat }) =>
        phone_e164
          ? [[phone_e164, { ...chat, ...(last.get(last_message_id ?? '') ?? PLAIN) }]]
          : [],
      ),
    );
  }

  private async lastMessages(ids: string[]): Promise<Map<string, CrmLastMessage>> {
    if (ids.length === 0) return new Map();
    const found = rows(
      await this.db
        .from('messages')
        .select('id, interactive_payload, deleted_at')
        .in('id', ids)
        .limit(ids.length),
    );
    return new Map(
      found.map((m) => [
        m.id,
        { last_payload: m.interactive_payload, last_deleted: m.deleted_at !== null },
      ]),
    );
  }

  /** The enabled admins, salespeople and teachers among `ids`. */
  async staff(ids: readonly string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    const found = rows(
      await this.db
        .from('profiles')
        .select('id')
        .in('id', [...ids])
        .in('role', [...STAFF_ROLES])
        .is('disabled_at', null)
        .limit(ids.length),
    );
    return new Set(found.map((p) => p.id));
  }
}
