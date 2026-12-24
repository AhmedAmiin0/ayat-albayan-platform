import { z } from 'zod';

// docs/77-crm-pipeline-plan «Moving a card»: the answers of boardMove, worded by the apps only.

export const PIPELINE_MOVE_KINDS = ['current', 'free', 'confirm', 'action', 'refused'] as const;
export const pipelineMoveKindSchema = z.enum(PIPELINE_MOVE_KINDS);
export type PipelineMoveKind = z.infer<typeof pipelineMoveKindSchema>;

/** Why a stage is refused, asks for confirmation or opens something; null for current and free. */
export const PIPELINE_MOVE_REASONS = [
  'converted_fixed',
  'new_is_automatic',
  'contact_first',
  'not_from_here',
  'already_subscribed',
  'teacher_number',
  'trial_ahead',
  'trial_not_yet',
  'trial_not_held',
  'no_right',
  'no_number',
  'follow_up',
  'no_trial_found',
  'lost',
  'book_trial',
  'subscribe',
] as const;
export const pipelineMoveReasonSchema = z.enum(PIPELINE_MOVE_REASONS);
export type PipelineMoveReason = z.infer<typeof pipelineMoveReasonSchema>;

/** The reasons of an action: the apps word what it opens from them. */
export const pipelineOpeningSchema = pipelineMoveReasonSchema.extract(['book_trial', 'subscribe']);
export type PipelineOpening = z.infer<typeof pipelineOpeningSchema>;

/** What an action opens: the booking wizard, the sales register dialog, or the chat. */
export const PIPELINE_OPENS = ['wizard', 'register', 'chat'] as const;
export const pipelineOpensSchema = z.enum(PIPELINE_OPENS);
export type PipelineOpens = z.infer<typeof pipelineOpensSchema>;

/** The trial state of a lead's family, the first match winning (docs/77 «The facts»). */
export const PIPELINE_TRIAL_STATES = ['ahead', 'attended', 'awaiting', 'missed', 'none'] as const;
export const pipelineTrialStateSchema = z.enum(PIPELINE_TRIAL_STATES);
export type PipelineTrialState = z.infer<typeof pipelineTrialStateSchema>;

/** none, a family, or a teacher's number; a family wins over a teacher. */
export const PIPELINE_FAMILIES = ['none', 'family', 'teacher'] as const;
export const pipelineFamilySchema = z.enum(PIPELINE_FAMILIES);
export type PipelineFamily = z.infer<typeof pipelineFamilySchema>;

/** Why a sales viewer may not move a card while ownership is enforced. */
export const PIPELINE_LOCKS = ['other_owner', 'no_owner'] as const;
export const pipelineLockSchema = z.enum(PIPELINE_LOCKS);
export type PipelineLock = z.infer<typeof pipelineLockSchema>;
