import { LEAD_STATUSES, leadStatusSchema, type LeadStatus } from '@ab/catalog';
import { z } from 'zod';
import type { PipelineBoard, PipelineCard } from '@ab/shared';
import type { RegisterThread } from '@/features/messaging/inbox';
import type { PipelineBase, PipelineSearch } from '@/features/sales/pipeline/api';
import { t } from '@ab/web-kit';
import { leadStatusStyle } from '@ab/money';
import { stageLabel } from '@/features/sales/pipeline/api';
import type { BoardColumn, SearchPatch } from './board.types';
import type { MoveToast } from './move.types';

/** The filter a role opens on, left out of the URL: mine for sales, all for the admin. */
export const DEFAULT_OWNER = { admin: 'all', sales: 'mine' } as const;

const countsSchema = z.record(leadStatusSchema, z.number());

/** Every stage's count; a stage the answer lacks is 0. */
export function countsOf(board: PipelineBoard | undefined): Record<LeadStatus, number> {
  const of = (stage: LeadStatus) => board?.stages.find((s) => s.stage === stage)?.count ?? 0;
  return countsSchema.parse(Object.fromEntries(LEAD_STATUSES.map((s) => [s, of(s)])));
}

/** No stage or an unknown one: the first stage with a card, in LEAD_STATUSES order, else new. */
export function stageOf(
  asked: LeadStatus | undefined,
  board: PipelineBoard | undefined,
): LeadStatus {
  if (asked !== undefined) return asked;
  const counts = countsOf(board);
  return LEAD_STATUSES.find((s) => counts[s] > 0) ?? 'new';
}

export const columnsOf = (board: PipelineBoard | undefined): BoardColumn<PipelineCard>[] =>
  (board?.stages ?? []).map((s) => ({
    key: s.stage,
    label: stageLabel(s.stage),
    mark: leadStatusStyle[s.stage],
    count: s.count,
    cards: s.cards,
  }));

/** A stage key of the shared board back as a lead status; anything else is none. */
export const leadStageOf = (key: string | undefined): LeadStatus | undefined =>
  leadStatusSchema.optional().catch(undefined).parse(key);

/** The list's walked cursors (back and reload show the same page). */
export const walkedOf = (search: PipelineSearch): readonly string[] => search.after ?? [];
export const walked = (search: PipelineSearch): boolean => walkedOf(search).length > 0;

/** One page back; none left writes no `after` at all. */
export const backOf = (search: PipelineSearch): string[] | undefined => {
  const back = walkedOf(search).slice(0, -1);
  return back.length > 0 ? back : undefined;
};

/** view on the toast after a move opens that stage's list; a failure has none. */
export function toastActionOf(toast: MoveToast | null, view: (stage: LeadStatus) => void) {
  const stage = toast?.stage ?? null;
  return stage === null
    ? undefined
    : { label: t.crm.pipeline.move.view, onClick: () => view(stage) };
}

/** Changing the stage, the owner or the tab drops the walked cursors; a default stays out. */
export function searchWith(
  search: PipelineSearch,
  patch: SearchPatch,
  base: PipelineBase,
): PipelineSearch {
  const next = { ...search, ...patch, after: undefined };
  return {
    ...next,
    tab: next.tab === 'board' ? undefined : next.tab,
    owner: next.owner === DEFAULT_OWNER[base] ? undefined : next.owner,
  };
}

/** Nothing under mine: the board is empty because of the filter, not the academy. */
export const emptyMine = (board: PipelineBoard | undefined): boolean =>
  board?.owner === 'mine' && board.stages.every((s) => s.count === 0);

/** What the sales register dialog needs of a card: the lead, its number and its name. */
export const registerThreadOf = (card: PipelineCard): RegisterThread => ({
  lead_id: card.lead_id,
  phone_e164: card.phone ?? '',
  lead_name: card.name,
  display_name: null,
  lead_source: null,
});

/** What a drop on `to` asks: the card and its answer there; nothing for an unknown card. */
export function dropOf(board: PipelineBoard | undefined, d: { to: LeadStatus; id: string }) {
  const card = cardOn(board, d.id);
  const answer = card?.moves.find((m) => m.stage === d.to);
  return card === undefined || answer === undefined ? null : { card, kind: answer.kind };
}

/** The register dialog's chat for the card it is open on, else none. */
export const registerOf = (card: PipelineCard | null): RegisterThread | null =>
  card === null ? null : registerThreadOf(card);

/** The card a drop names, among the board's cards. */
export const cardOn = (board: PipelineBoard | undefined, id: string): PipelineCard | undefined =>
  board?.stages.flatMap((s) => s.cards).find((c) => c.lead_id === id);
