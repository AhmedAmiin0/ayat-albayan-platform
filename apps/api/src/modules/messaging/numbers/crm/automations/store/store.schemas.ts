import { id, instant } from '@ab/core';
import { automationStepsSchema } from '@ab/shared';
import { z } from 'zod';

/** One row of crm_automation_claim. */
export const claimedRunSchema = z.object({
  run_id: id(),
  automation_id: id(),
  version_id: id(),
  contact_id: id(),
  next_step: z.string().nullable(),
  depth: z.int(),
  is_test: z.boolean(),
  started_at: instant,
  version: z.int(),
});
export type ClaimedRun = z.infer<typeof claimedRunSchema>;

/** One row of crm_automation_facts: all a pass needs to decide a run's next step. */
export const runFactsSchema = z.object({
  run_id: id(),
  run_state: z.string(),
  automation_state: z.string(),
  include_families: z.boolean(),
  on_by: id().nullable(),
  on_by_active: z.boolean(),
  sender_key: id().nullable(),
  steps: automationStepsSchema,
  contact_found: z.boolean(),
  tag_ids: z.array(id()),
  fields: z.record(z.string(), z.string()),
  is_lead: z.boolean(),
  has_guardian: z.boolean(),
  lead_status: z.string().nullable(),
  follow_up_paused: z.boolean(),
  last_inbound_at: instant.nullable(),
  staff_wrote: z.boolean(),
  stopped: z.boolean(),
  today_sent: z.int(),
  zone: z.string(),
  conversation_id: id().nullable(),
  display_name: z.string().nullable(),
});
export type RunFacts = z.infer<typeof runFactsSchema>;

export const startedSchema = z.object({ started: z.int(), ended: z.int().optional() });

export const testResultSchema = z.discriminatedUnion('result', [
  z.object({ result: z.literal('ok'), run_id: id() }),
  z.object({ result: z.enum(['not_team', 'no_version', 'busy', 'not_found']) }),
]);
export type TestResult = z.infer<typeof testResultSchema>;

export const writeResultSchema = z.enum([
  'ok',
  'stale',
  'not_found',
  'state_changed',
  'no_version',
]);
export type WriteResult = z.infer<typeof writeResultSchema>;
