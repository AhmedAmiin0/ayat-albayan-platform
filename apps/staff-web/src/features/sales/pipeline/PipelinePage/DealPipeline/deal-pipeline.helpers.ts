import type { DealBoard, DealCard as DealCardData, DealCardsPage } from '@ab/shared';
import { t } from '@ab/web-kit';
import { createElement } from 'react';
import { DealCard } from '@/features/sales/pipeline/DealCard';
import { fill, isolated, type DealFailure, type PipelineTab } from '@/features/sales/pipeline/api';
import type { MoveRow } from '@/features/sales/pipeline/PipelinePage/MoveDialog';
import type {
  BoardColumn,
  CardKind,
} from '@/features/sales/pipeline/PipelinePage/model/board.types';
import type { DealCardsContext } from './DealPipeline.types';

const P = t.crm.pipeline;

/** The deal card on the shared board and list. */
export const dealKind = (ctx: DealCardsContext): CardKind<DealCardData> => ({
  keyOf: (card) => card.deal_id,
  emptyText: P.deals.empty,
  render: (card, onBoard) =>
    createElement(DealCard, {
      card,
      ...ctx,
      draggable: onBoard,
      pending: ctx.pendingId === card.deal_id,
    }),
});

export const dealColumns = (board: DealBoard | undefined): BoardColumn<DealCardData>[] =>
  (board?.stages ?? []).map((s) => ({
    key: s.id,
    label: s.name,
    spoken: isolated(s.name),
    mark: null,
    count: s.count,
    cards: s.cards,
  }));

/** The asked stage when the pipeline has it, else the first with a deal, else the first. */
export function dealStageOf(asked: string | undefined, board: DealBoard | undefined): string {
  const stages = board?.stages ?? [];
  const picks = [stages.find((s) => s.id === asked), stages.find((s) => s.count > 0), stages[0]];
  return picks.find((s) => s !== undefined)?.id ?? '';
}

export const stageName = (board: DealBoard | undefined, id: string): string =>
  board?.stages.find((s) => s.id === id)?.name ?? '';

/** The stage chips of the list: every stage with its count. */
export const dealTabs = (board: DealBoard | undefined) =>
  (board?.stages ?? []).map((s) => ({
    value: s.id,
    label: s.name,
    count: s.count,
    ariaLabel: fill(P.card.column, { stage: isolated(s.name), count: String(s.count) }),
  }));

/** The move dialog's rows: every other stage a button, the current one plain text. */
export const dealRows = (board: DealBoard | undefined, card: DealCardData): MoveRow[] =>
  (board?.stages ?? []).map((s) => ({
    key: s.id,
    label: s.name,
    text: s.id === card.stage_id ? P.move.current : null,
    opens: null,
    note: null,
  }));

const WORDS: Readonly<Record<DealFailure['code'], (f: DealFailure, b?: DealBoard) => string>> = {
  stage_changed: (f, b) =>
    fill(P.deals.stageChanged, { stage: isolated(stageName(b, f.stage ?? '')) }),
  gone: () => P.deals.gone,
  failed: () => P.errors.failed,
  source_changed: () => P.errors.source_changed,
  pipeline_missing: () => P.errors.pipeline_missing,
  stage_not_empty: () => P.errors.stage_not_empty,
  pipeline_not_empty: () => P.errors.pipeline_not_empty,
  pipeline_in_use: () => P.errors.pipeline_in_use,
  stage_missing: () => P.errors.stage_missing,
  name_taken: () => P.errors.name_taken,
  contacts_required: () => P.errors.contacts_required,
};

/** A refused or failed deal move in words; a new stage is named from the board. */
export const dealFailureText = (failure: DealFailure, board: DealBoard | undefined): string =>
  WORDS[failure.code](failure, board);

/** The board's error: 403 without contacts.read says why, anything else the failure. */
export const boardErrorText = (failure: DealFailure | null): string =>
  failure?.code === 'contacts_required' ? P.errors.contacts_required : P.states.failed;

interface ScreenAsk {
  tab: PipelineTab;
  page: DealCardsPage | undefined;
  board: DealBoard | undefined;
}

const columnDeals = (board: DealBoard | undefined, stage: string): readonly DealCardData[] =>
  board?.stages.find((s) => s.id === stage)?.cards ?? [];

/** The deals of a stage now on screen: the list's page, or the board's column. */
export const dealsOnScreen =
  ({ tab, page, board }: ScreenAsk) =>
  (stage: string): readonly DealCardData[] =>
    tab === 'list' ? (page?.items ?? []) : columnDeals(board, stage);

const NOT_YET = new Date(0).toISOString();

/** What every deal card is drawn with; the board's server_now counts the ages. */
export const dealContext = (
  board: DealBoard | undefined,
  m: Pick<DealCardsContext, 'pendingId'> & { open: (card: DealCardData) => void },
): DealCardsContext => {
  const b = board ?? { server_now: NOT_YET, owners_shown: false, can_move: false };
  const flags = { ownersShown: b.owners_shown, canMove: b.can_move };
  return { now: new Date(b.server_now), ...flags, pendingId: m.pendingId, onMove: m.open };
};

/** Nothing under mine: the board is empty because of the filter, not the academy. */
export const dealsEmptyMine = (board: DealBoard | undefined): boolean =>
  board?.owner === 'mine' && board.stages.every((s) => s.count === 0);

export const toastViewOf = (stage: string | null | undefined, view: (stage: string) => void) =>
  stage == null ? undefined : { label: P.move.view, onClick: () => view(stage) };

/** The pipeline picker's choices: every live pipeline in order. */
export const pickerOptions = (board: DealBoard | undefined) =>
  (board?.pipelines ?? []).map((p) => ({ value: p.id, label: p.name }));

/**
 * After a failed deal move (docs/77 «Races»), as for leads: the deal moved, went or its stage went,
 * so the dialog closes, the board reloads and a toast says why; anything else stays in the dialog.
 */
export const DEAL_FAILURE_CLOSES: Readonly<Record<DealFailure['code'], boolean>> = {
  stage_changed: true,
  gone: true,
  stage_missing: true,
  source_changed: true,
  failed: false,
  pipeline_missing: false,
  stage_not_empty: false,
  pipeline_not_empty: false,
  pipeline_in_use: false,
  name_taken: false,
  contacts_required: false,
};
