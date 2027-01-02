import type { LeadStatus } from '@ab/catalog';
import type { PipelineBoard, PipelineCard, PipelineCardsPage } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { PipelineBase, PipelineTab } from '@/features/sales/pipeline/api';
import type { CardsContext } from './board.types';

const P = t.crm.pipeline;

export const PIPELINE_TABS_ID = 'pipeline-tabs';

export const pipelineTabs = () => [
  { value: 'board' as const, label: P.tabs.board },
  { value: 'list' as const, label: P.tabs.list },
];

interface ContextAsk {
  base: PipelineBase;
  board: PipelineBoard | undefined;
  pendingId: string | null;
  onMove: (card: PipelineCard) => void;
}

const NOT_YET = { server_now: new Date(0).toISOString(), owners_shown: false, can_move: false };

/** What every card is drawn with; the board's server_now counts the ages. */
export function cardsContext({ base, board, pendingId, onMove }: ContextAsk): CardsContext {
  const b = board ?? NOT_YET;
  const flags = { ownersShown: b.owners_shown, canMove: b.can_move };
  return { base, now: new Date(b.server_now), ...flags, pendingId, onMove };
}

interface ScreenAsk {
  tab: PipelineTab;
  page: PipelineCardsPage | undefined;
  board: PipelineBoard | undefined;
}

/** The cards of a stage now on screen: the list's page, or the board's column. */
const columnCards = (board: PipelineBoard | undefined, stage: LeadStatus) =>
  board?.stages.find((s) => s.stage === stage)?.cards ?? [];

export const onScreenOf =
  ({ tab, page, board }: ScreenAsk) =>
  (stage: LeadStatus): readonly PipelineCard[] =>
    tab === 'list' ? (page?.items ?? []) : columnCards(board, stage);
