import type {
  PipelineFamily,
  PipelineMoveKind,
  PipelineMoveReason,
  PipelineOpens,
  PipelineTrialState,
} from '@ab/shared';

/** The two stages that start automatic follow-ups. */
export type FollowUpStage = 'interested_no_slot' | 'no_reply';

/** What a move is judged on, read fresh by the server (docs/77-crm-pipeline-plan «The facts»). */
export interface MoveFacts {
  family: PipelineFamily;
  /** A child of the family with a subscription that is not trial or cancelled. */
  subscribed: boolean;
  trial: PipelineTrialState;
  /** The start of the trial the words name (ahead), else null. */
  trialAt: string | null;
  /** When the next automatic follow-up would go out if the lead moved there; null = none. */
  followUpAt: Record<FollowUpStage, string | null>;
}

export interface MoveAnswer {
  kind: PipelineMoveKind;
  reason: PipelineMoveReason | null;
  at: string | null;
}

/** The pipeline's two base roles; a teacher or assistant never gets here. */
export type PipelineBase = 'admin' | 'sales';

/** Who acts, for what an action opens: base role, inbox.read and booking.write. */
export interface OpensViewer {
  base: PipelineBase;
  inbox: boolean;
  booking: boolean;
}

export interface OpensInput {
  reason: 'book_trial' | 'subscribe';
  family: PipelineFamily;
  viewer: OpensViewer;
}

export interface OpensAnswer {
  kind: 'action' | 'refused';
  reason: PipelineMoveReason;
  opens: PipelineOpens | null;
}

export interface LockInput {
  base: PipelineBase;
  enforced: boolean;
  assignedTo: string | null;
  viewer: string;
}
