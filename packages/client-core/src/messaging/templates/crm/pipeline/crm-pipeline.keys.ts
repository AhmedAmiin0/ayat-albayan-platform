import type { LeadStatus } from '@ab/catalog';
import type { PipelineOwner } from '@ab/shared';

const all = ['crm', 'pipeline'] as const;

interface DealStageKey {
  pipeline: string;
  stage: string;
  owner: PipelineOwner | undefined;
}

interface StageKey {
  stage: LeadStatus;
  owner: PipelineOwner | undefined;
}

/**
 * THE key factory of the pipeline: every read sits under one root, so an event, a move or the
 * channel joining again makes the board and every stage list stale at once.
 */
export const crmPipelineKeys = {
  all: (): readonly unknown[] => all,
  board: (owner: PipelineOwner | undefined): readonly unknown[] => [...all, 'board', owner ?? null],
  stage: (stage: LeadStatus, owner: PipelineOwner | undefined): readonly unknown[] => [
    ...all,
    'stage',
    stage,
    owner ?? null,
  ],
  page: (ask: StageKey & { cursor: string | undefined }): readonly unknown[] => [
    ...crmPipelineKeys.stage(ask.stage, ask.owner),
    ask.cursor ?? null,
  ],
  list: (ask: StageKey): readonly unknown[] => [
    ...crmPipelineKeys.stage(ask.stage, ask.owner),
    'infinite',
  ],
  /** Every deal read: a deal or contact event makes these stale, not the lead cards. */
  deals: (): readonly unknown[] => [...all, 'deals'],
  dealBoard: (ask: {
    pipeline: string | undefined;
    owner: PipelineOwner | undefined;
  }): readonly unknown[] => [
    ...crmPipelineKeys.deals(),
    'board',
    ask.pipeline ?? null,
    ask.owner ?? null,
  ],
  dealStage: (ask: DealStageKey): readonly unknown[] => [
    ...crmPipelineKeys.deals(),
    'stage',
    ask.pipeline,
    ask.stage,
    ask.owner ?? null,
  ],
  dealPage: (ask: DealStageKey & { cursor: string | undefined }): readonly unknown[] => [
    ...crmPipelineKeys.dealStage(ask),
    ask.cursor ?? null,
  ],
  dealList: (ask: DealStageKey): readonly unknown[] => [
    ...crmPipelineKeys.dealStage(ask),
    'infinite',
  ],
  ofChat: (conversation: string): readonly unknown[] => [
    ...crmPipelineKeys.deals(),
    'chat',
    conversation,
  ],
  contacts: (q: string): readonly unknown[] => [...crmPipelineKeys.deals(), 'contacts', q],
  pipelines: (): readonly unknown[] => [...all, 'pipelines'],
};
