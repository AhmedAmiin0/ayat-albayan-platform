import type { LeadStatus, Permission } from '@ab/catalog';
import type { Database } from '@ab/db';
import type { PipelinePerson } from '@ab/shared';
import type { FollowUpWindow } from '@/modules/messaging/follow-ups';
import type { TrialLesson } from '@/modules/sales/pipeline/trial';
import type { PipelineBase } from '@/modules/sales/pipeline/move';

type Fns = Database['public']['Functions'];

/** One row of crm_pipeline_cards (migration 20261230000100). */
export type PipelineCardRow = Fns['crm_pipeline_cards']['Returns'][number];
/** One trial-shaped lesson of a lead's family (crm_pipeline_trials). */
export type PipelineTrialRow = Fns['crm_pipeline_trials']['Returns'][number];

export type OwnerMode = 'all' | 'mine' | 'none' | 'person';

/** crm_pipeline_cards' filters: the board (stage null), one stage's page, or one lead. */
export interface PipelineCardsAsk {
  viewer: string;
  mode: OwnerMode;
  owner: string | null;
  stage: LeadStatus | null;
  after: { at: string; id: string } | null;
  limit: number;
  lead: string | null;
}

/** Who reads or moves: only the admin and sales base roles reach the pipeline. */
export interface PipelineViewer {
  id: string;
  base: PipelineBase;
  keys: readonly Permission[];
  canMove: boolean;
}

/** What every card is built with, read once per request. */
export interface CardContext {
  viewer: PipelineViewer;
  now: Date;
  trials: ReadonlyMap<string, TrialLesson[]>;
  timing: FollowUpWindow | null;
  enforced: boolean;
  names: ReadonlyMap<string, PipelinePerson>;
}
