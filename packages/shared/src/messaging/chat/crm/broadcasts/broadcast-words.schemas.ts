import { z } from 'zod';

/** A campaign's life (docs/77-crm-campaigns-plan, Data): crm_broadcast_move is its only writer. */
export const BROADCAST_STATES = [
  'draft',
  'scheduled',
  'running',
  'paused',
  'held',
  'done',
  'cancelled',
] as const;
export const broadcastStateSchema = z.enum(BROADCAST_STATES);
export type BroadcastState = z.infer<typeof broadcastStateSchema>;

/** One person of a campaign, fixed at the start. */
export const PEOPLE_STATES = ['waiting', 'queued', 'left_out', 'stopped'] as const;
export const peopleStateSchema = z.enum(PEOPLE_STATES);
export type PeopleState = z.infer<typeof peopleStateSchema>;

/** Why a member is left out at the start, first reason wins (rule 5). */
export const LEFT_OUT_REASONS = [
  'stopped',
  'never_wrote',
  'recent_ad',
  'no_address',
  'wrong_number',
] as const;
export const leftOutReasonSchema = z.enum(LEFT_OUT_REASONS);
export type LeftOutReason = z.infer<typeof leftOutReasonSchema>;

/** What a person of the report reads, computed from the people row and its message row. */
export const BROADCAST_OUTCOMES = [
  'waiting',
  'queued',
  'sent',
  'delivered',
  'read',
  'failed',
  'uncertain',
  'left_out',
  'stopped',
] as const;
export const broadcastOutcomeSchema = z.enum(BROADCAST_OUTCOMES);
export type BroadcastOutcome = z.infer<typeof broadcastOutcomeSchema>;

/** Why the job held a running campaign (rule 10); a person presses «متابعة». */
export const HOLD_REASONS = [
  'fail_rate',
  'spam_limit',
  'no_balance',
  'token',
  'template_paused',
  'sender_gone',
] as const;
export const holdReasonSchema = z.enum(HOLD_REASONS);
export type HoldReason = z.infer<typeof holdReasonSchema>;

/** Why a running campaign sent nothing in the last pass. */
export const WAIT_REASONS = ['rest', 'day_cap', 'no_room', 'sender_busy', 'section_off'] as const;
export const waitReasonSchema = z.enum(WAIT_REASONS);
export type WaitReason = z.infer<typeof waitReasonSchema>;

/** Why a person was stopped after the start. */
export const STOP_REASONS = [
  'stopped',
  'wrote_after_start',
  'became_family',
  'cancelled',
  'contact_gone',
  'merged',
  'not_sent_in_time',
  'left_audience',
] as const;
export const stopReasonSchema = z.enum(STOP_REASONS);
export type StopReason = z.infer<typeof stopReasonSchema>;

/** The fixed groups of rule 3; not exclusive. */
export const AUDIENCE_GROUPS = [
  'package_finished',
  'trial_attended',
  'will_subscribe',
  'never_answered',
] as const;
export const audienceGroupSchema = z.enum(AUDIENCE_GROUPS);
export type AudienceGroup = z.infer<typeof audienceGroupSchema>;
