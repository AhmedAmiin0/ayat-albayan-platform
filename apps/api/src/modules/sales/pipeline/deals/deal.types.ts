import type { Database } from '@ab/db';
import type { OwnerMode } from '@/modules/sales/pipeline/board';

type Fns = Database['public']['Functions'];

/** One row of crm_deal_cards (migration 20261230000140). */
export type DealCardRow = Fns['crm_deal_cards']['Returns'][number];
/** One row of crm_deals_of_conversation: the contact panel's deals. */
export type DealOfChatRow = Fns['crm_deals_of_conversation']['Returns'][number];
/** One row of crm_deal_contacts: the deal dialog's contact search. */
export type DealContactRow = Fns['crm_deal_contacts']['Returns'][number];
/** The one row of crm_deal_create, crm_deal_move and crm_deal_update (migration 150). */
export type DealOutcomeRow = Fns['crm_deal_move']['Returns'][number];

/** crm_deal_cards' filters: the board (stage null), one stage's page, or one deal. */
export interface DealCardsAsk {
  viewer: string;
  pipeline: string;
  mode: OwnerMode;
  owner: string | null;
  stage: string | null;
  after: { at: string; id: string } | null;
  limit: number;
  deal: string | null;
}

export interface DealCreateAsk {
  viewer: string;
  pipeline: string;
  stage: string;
  contact: string;
  title: string;
}

export interface DealMoveAsk {
  viewer: string;
  deal: string;
  from: string;
  to: string;
}

/** A new title (title set, archive false) or archive (title null). */
export interface DealUpdateAsk {
  viewer: string;
  deal: string;
  title: string | null;
  archive: boolean;
}
