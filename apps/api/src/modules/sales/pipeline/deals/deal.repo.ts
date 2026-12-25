import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import type {
  DealCardRow,
  DealCardsAsk,
  DealContactRow,
  DealCreateAsk,
  DealMoveAsk,
  DealOfChatRow,
  DealOutcomeRow,
  DealUpdateAsk,
} from './deal.types';

/** An RPC that answered no row did nothing the viewer may see. */
const first = (found: DealOutcomeRow[]): DealOutcomeRow =>
  found[0] ?? { outcome: 'not_found', deal_id: null, stage_id: null };

/**
 * The deal RPCs (migrations 20261230000140-150), service role only. Visibility is SQL's: every
 * call passes the viewer, and nothing here selects the deal tables directly.
 */
@Injectable()
export class DealRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async cards(ask: DealCardsAsk): Promise<DealCardRow[]> {
    return rows(
      await this.db.rpc('crm_deal_cards', {
        ...{ p_viewer: ask.viewer, p_pipeline: ask.pipeline, p_owner_mode: ask.mode },
        ...{ p_owner: ask.owner, p_stage: ask.stage, p_limit: ask.limit, p_deal: ask.deal },
        ...{ p_after_at: ask.after?.at ?? null, p_after_id: ask.after?.id ?? null },
      }),
    );
  }

  async ofChat(viewer: string, conversation: string): Promise<DealOfChatRow[]> {
    return rows(
      await this.db.rpc('crm_deals_of_conversation', {
        p_viewer: viewer,
        p_conversation: conversation,
      }),
    );
  }

  async contacts(viewer: string, q: string): Promise<DealContactRow[]> {
    return rows(await this.db.rpc('crm_deal_contacts', { p_viewer: viewer, p_q: q }));
  }

  async create(ask: DealCreateAsk): Promise<DealOutcomeRow> {
    const res = await this.db.rpc('crm_deal_create', {
      ...{ p_viewer: ask.viewer, p_pipeline: ask.pipeline, p_stage: ask.stage },
      ...{ p_contact: ask.contact, p_title: ask.title },
    });
    return first(rows(res));
  }

  async move(ask: DealMoveAsk): Promise<DealOutcomeRow> {
    const res = await this.db.rpc('crm_deal_move', {
      ...{ p_viewer: ask.viewer, p_deal: ask.deal, p_from: ask.from, p_to: ask.to },
    });
    return first(rows(res));
  }

  async update(ask: DealUpdateAsk): Promise<DealOutcomeRow> {
    const res = await this.db.rpc('crm_deal_update', {
      ...{ p_viewer: ask.viewer, p_deal: ask.deal, p_title: ask.title, p_archive: ask.archive },
    });
    return first(rows(res));
  }
}
