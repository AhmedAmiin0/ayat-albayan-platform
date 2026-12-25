import { LEAD_STATUSES } from '@ab/catalog';
import { z } from 'zod';

export const AUTOMATION_STATES = ['off', 'on', 'stopped'] as const;
export const automationStateSchema = z.enum(AUTOMATION_STATES);
export type AutomationState = z.infer<typeof automationStateSchema>;

export const RUN_STATES = ['waiting', 'working', 'done', 'ended', 'failed'] as const;
export const runStateSchema = z.enum(RUN_STATES);
export type RunState = z.infer<typeof runStateSchema>;

/** Why a run ended before its last step (docs/77-crm-automations-plan rule 10). */
export const END_REASONS = [
  'replied',
  'staff_wrote',
  'stopped',
  'became_family',
  'paused_by_staff',
  'follow_ups_active',
  'staff_stop',
  'turned_off',
  'section_off',
  'window_closed',
  'merged',
  'contact_gone',
] as const;
export const endReasonSchema = z.enum(END_REASONS);
export type EndReason = z.infer<typeof endReasonSchema>;

/** Why an automation stopped itself (rule 8, rule 14). */
export const STOP_REASONS = ['too_many_starts', 'actor_gone'] as const;
export const stopReasonSchema = z.enum(STOP_REASONS);
export type StopReason = z.infer<typeof stopReasonSchema>;

export const TRIGGER_KINDS = ['tag_added', 'message', 'stage_changed', 'schedule'] as const;
export const triggerKindSchema = z.enum(TRIGGER_KINDS);
export type TriggerKind = z.infer<typeof triggerKindSchema>;

export const STEP_KINDS = ['wait', 'send', 'condition', 'tag', 'assign', 'end'] as const;
export const stepKindSchema = z.enum(STEP_KINDS);
export type StepKind = z.infer<typeof stepKindSchema>;

export const CONDITION_KINDS = [
  'has_tag',
  'field_equals',
  'stage_is',
  'new_client',
  'answered',
] as const;
export const conditionKindSchema = z.enum(CONDITION_KINDS);
export type ConditionKind = z.infer<typeof conditionKindSchema>;

/** What refuses a publish (rule 6), each with the step it stands on. */
export const PUBLISH_PROBLEMS = [
  'text_outside_window',
  'template_not_ready',
  'adds_own_start',
  'too_big',
  'not_ready',
  'no_start',
  'no_steps',
  'no_sender',
] as const;
export const publishProblemKindSchema = z.enum(PUBLISH_PROBLEMS);
export type PublishProblemKind = z.infer<typeof publishProblemKindSchema>;

/** The limits of the tree (rule 4). */
export const MAX_STEPS = 20;
export const MAX_LEVELS = 3;

/** A lead status, as a stage start or a condition names it. */
export const stageSchema = z.enum(LEAD_STATUSES);
