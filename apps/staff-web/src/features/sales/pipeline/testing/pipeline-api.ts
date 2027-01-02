import { LEAD_STATUSES, type LeadStatus } from '@ab/catalog';
import type { PipelineBoard, PipelineCard, PipelineMove } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';

// Tests only: the pipeline reads answered on a mock call(), as the page asks them.

export const NOW = '2026-12-30T10:00:00.000Z';

/** A board over these cards: each stage counts its cards (or `counts` says more). */
export function aBoard(
  cards: readonly PipelineCard[],
  patch: Partial<PipelineBoard> & { counts?: Partial<Record<LeadStatus, number>> } = {},
): PipelineBoard {
  const { counts = {}, ...rest } = patch;
  return {
    source: 'lead_status',
    owner: 'all',
    owners_shown: true,
    owners: [],
    can_move: true,
    stages: LEAD_STATUSES.map((stage) => {
      const inStage = cards.filter((c) => c.stage === stage);
      return { stage, count: counts[stage] ?? inStage.length, cards: inStage };
    }),
    server_now: NOW,
    ...rest,
  };
}

export function answerBoard(api: MockCall, board: PipelineBoard): void {
  api.answer('GET', '/crm/pipeline', board);
}

export function answerPage(
  api: MockCall,
  page: { stage: LeadStatus; items: PipelineCard[]; next?: string | null },
): void {
  api.answer('GET', '/crm/pipeline/cards', {
    stage: page.stage,
    count: page.items.length,
    items: page.items,
    next_cursor: page.next ?? null,
    server_now: NOW,
  });
}

/** Every /crm/ request the page made, as `METHOD path`. */
export const pipelineCalls = (api: MockCall): string[] =>
  api
    .requests()
    .filter((r) => r.path.startsWith('/crm/'))
    .map((r) => `${r.method} ${r.path}`);

type MoveOverride = Partial<Omit<PipelineMove, 'stage'>>;

/** The card's 8 answers: current for its own stage, free elsewhere, unless overridden. */
export function movesOf(
  stage: LeadStatus,
  overrides: Partial<Record<LeadStatus, MoveOverride>> = {},
): PipelineMove[] {
  return LEAD_STATUSES.map((to) => ({
    stage: to,
    kind: to === stage ? 'current' : 'free',
    reason: null,
    at: null,
    opens: null,
    ...overrides[to],
  }));
}
