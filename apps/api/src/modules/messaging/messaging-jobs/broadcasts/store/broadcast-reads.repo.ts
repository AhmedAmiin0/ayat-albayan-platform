import type { Json } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError, rows } from '@/common/db/errors';
import type { BroadcastPersonFacts, BroadcastTemplateRecord } from './store.types';

/** A campaign as big as the people source allows; tagging reads at most this many. */
const PEOPLE_MAX = 1000;

interface Viewed {
  viewer: string;
  id: string;
}

interface PeopleQuery extends Viewed {
  outcome: string | null;
  after: string | null;
  limit: number;
}

/** The campaigns' service_role reads (migrations 20270102000120, 150), viewer checked in SQL. */
@Injectable()
export class CrmBroadcastReadsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async counts(viewer: string, ids: readonly string[]) {
    if (ids.length === 0) return [];
    return rows(await this.db.rpc('crm_broadcast_counts', { p_viewer: viewer, p_ids: [...ids] }));
  }

  async preview({ viewer, id }: Viewed): Promise<Json> {
    return maybe(await this.db.rpc('crm_broadcast_preview', { p_viewer: viewer, p_id: id }));
  }

  async people(q: PeopleQuery) {
    const args = {
      p_viewer: q.viewer,
      p_id: q.id,
      p_outcome: q.outcome,
      p_after: q.after,
      p_limit: q.limit,
    };
    return rows(await this.db.rpc('crm_broadcast_people_page', args));
  }

  /** Each person with its row, for tagging by outcome. */
  async facts(id: string): Promise<BroadcastPersonFacts[]> {
    return rows(
      await this.db
        .from('crm_broadcast_people')
        .select('contact_id, state, message:messages(status, error_code, attempts)')
        .eq('broadcast_id', id)
        .order('id')
        .limit(PEOPLE_MAX)
        .overrideTypes<BroadcastPersonFacts[], { merge: false }>(),
    );
  }

  /** Approved marketing templates of the chat line with the numbers they are approved on. */
  async templates(): Promise<BroadcastTemplateRecord[]> {
    const found = rows(
      await this.db
        .from('message_templates')
        .select(
          'key, meta_name, body_ar, params, numbers:message_template_numbers(number_id, status)',
        )
        .eq('status', 'approved')
        .eq('category', 'marketing')
        .eq('line', 'chat')
        .limit(200),
    );
    return found.map(({ numbers, ...t }) => ({
      ...t,
      number_ids: numbers.filter((n) => n.status === 'approved').map((n) => n.number_id),
    }));
  }

  /** The running campaigns' senders and caps, for the today line. */
  async running(): Promise<{ sender_key: string | null; day_cap: number }[]> {
    return rows(
      await this.db
        .from('crm_broadcasts')
        .select('sender_key, day_cap')
        .eq('state', 'running')
        .limit(20),
    );
  }

  async room(number: string, zone: string): Promise<number> {
    return maybe(await this.db.rpc('crm_broadcast_room', { p_number: number, p_zone: zone }));
  }

  /** Campaign rows of the number since the academy day began. */
  async todayRows(number: string, since: Date): Promise<number> {
    const { count, error } = await this.db
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('number_id', number)
      .eq('direction', 'outbound')
      .eq('origin_kind', 'broadcast')
      .gte('created_at', since.toISOString());
    if (error) throw pgError(error);
    return count ?? 0;
  }

  /** The chat line's default number: the sender a new campaign starts with. */
  async defaultSender(): Promise<string | null> {
    const found = maybe(
      await this.db
        .from('wa_numbers')
        .select('id')
        .eq('purpose', 'chat')
        .eq('is_default', true)
        .eq('enabled', true)
        .maybeSingle(),
    );
    return found?.id ?? null;
  }

  /** Whether the tag exists and is not archived. */
  async liveTag(id: string): Promise<boolean> {
    const found = rows(
      await this.db.from('tags').select('id').eq('id', id).is('archived_at', null).limit(1),
    );
    return found.length > 0;
  }

  async tag(input: { contacts: readonly string[]; tag: string; by: string }): Promise<number> {
    const args = { p_contacts: [...input.contacts], p_tag: input.tag, p_by: input.by };
    return rows(await this.db.rpc('crm_contacts_tag', args)).length;
  }
}
