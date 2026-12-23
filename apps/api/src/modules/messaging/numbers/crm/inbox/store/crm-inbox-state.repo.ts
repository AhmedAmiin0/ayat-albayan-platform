import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { CrmConversation, CrmStatusWrite } from './store.types';

const CONVERSATION = 'id, channel, external_id, status, assignee_id, snoozed_until';

/** One chat's owner and status (conversations); writes go through the event RPCs (140). */
@Injectable()
export class CrmInboxStateRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async conversation(id: string): Promise<CrmConversation | null> {
    return maybe(
      await this.db.from('conversations').select(CONVERSATION).eq('id', id).maybeSingle(),
    );
  }

  /** The phone's one WhatsApp conversation (unique channel, external_id), as the tabs join it. */
  async idOf(phone: string): Promise<string | null> {
    const row = maybe(
      await this.db
        .from('conversations')
        .select('id')
        .eq('channel', 'whatsapp')
        .eq('external_id', phone)
        .maybeSingle(),
    );
    return row?.id ?? null;
  }

  /** Who else has the chat open: viewing it, seen since `since` (profile_presence_viewing_idx). */
  async viewers(input: { id: string; since: string; except: string }): Promise<string[]> {
    const found = rows(
      await this.db
        .from('profile_presence')
        .select('profile_id')
        .eq('viewing_id', input.id)
        .gte('last_seen_at', input.since)
        .neq('profile_id', input.except)
        .limit(20),
    );
    return found.map((r) => r.profile_id);
  }

  /** The lead's owner (commissions), read only: the inbox never writes leads.assigned_to. */
  async leadOwner(phone: string): Promise<string | null> {
    const row = maybe(
      await this.db
        .from('leads')
        .select('assigned_to')
        .eq('phone_e164', phone)
        .limit(1)
        .maybeSingle(),
    );
    return row?.assigned_to ?? null;
  }

  /** crm_inbox_take: false when someone else holds it (one claim wins). */
  async take(input: { id: string; profile: string }): Promise<boolean> {
    return maybe(
      await this.db.rpc('crm_inbox_take', { p_conversation: input.id, p_profile: input.profile }),
    );
  }

  /** false when the chat already had that assignee (nothing changed, no event). */
  async assign(input: { id: string; profile: string | null; by: string }): Promise<boolean> {
    return maybe(
      await this.db.rpc('crm_inbox_assign', {
        p_conversation: input.id,
        p_profile: input.profile,
        p_by: input.by,
      }),
    );
  }

  /** Compare-and-set on `from`: false when the status moved meanwhile. */
  async setStatus(w: CrmStatusWrite): Promise<boolean> {
    return maybe(
      await this.db.rpc('crm_inbox_set_status', {
        p_conversation: w.id,
        p_from: w.from,
        p_to: w.to,
        p_until: w.until,
      }),
    );
  }
}
