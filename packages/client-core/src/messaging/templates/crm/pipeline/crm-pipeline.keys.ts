import type { LeadStatus } from '@ab/catalog';
import type { PipelineOwner } from '@ab/shared';

const all = ['crm', 'pipeline'] as const;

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
};
