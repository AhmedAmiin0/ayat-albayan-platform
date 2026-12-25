import { id, instant } from '@ab/core';
import { z } from 'zod';
import { automationDraftSchema } from './automation-draft.schemas';
import {
  automationStateSchema,
  endReasonSchema,
  publishProblemKindSchema,
  runStateSchema,
  stepKindSchema,
  stopReasonSchema,
  triggerKindSchema,
} from './automation-words.schemas';

const version = z.int().positive();
/** An unknown state word reads as off, so a newer server never shows a wrong switch. */
const state = automationStateSchema.catch('off');

export const automationParamsSchema = z.strictObject({ id: id() });
export const automationContactParamsSchema = z.strictObject({ contactId: id() });

export const publishProblemSchema = z.object({
  problem: publishProblemKindSchema,
  step_key: z.string().nullable(),
  step_kind: stepKindSchema.nullable(),
});

export const automationRowSchema = z.object({
  id: id(),
  name: z.string(),
  state,
  stop_reason: stopReasonSchema.nullable().catch(null),
  trigger_kind: triggerKindSchema.nullable().catch(null),
  live_no: z.int().nullable(),
  starts_today: z.int().nonnegative(),
  imported: z.boolean(),
  version,
  updated_at: instant,
});
export type AutomationRow = z.infer<typeof automationRowSchema>;

export const automationListSchema = z.object({
  items: z.array(automationRowSchema),
  server_now: instant,
});
export type AutomationList = z.infer<typeof automationListSchema>;

export const automationDetailSchema = automationRowSchema.extend({
  draft: automationDraftSchema,
  live_published_at: instant.nullable(),
  problems: z.array(publishProblemSchema),
  server_now: instant,
});
export type AutomationDetail = z.infer<typeof automationDetailSchema>;

export const automationCreateSchema = z.strictObject({ name: z.string().trim().min(1).max(80) });
export type AutomationCreate = z.infer<typeof automationCreateSchema>;

export const automationSaveSchema = z.strictObject({ version, draft: automationDraftSchema });
export type AutomationSave = z.infer<typeof automationSaveSchema>;

export const automationPublishSchema = z.strictObject({ version });
export type AutomationPublish = z.infer<typeof automationPublishSchema>;

export const automationSwitchSchema = z.strictObject({
  from: automationStateSchema,
  to: z.enum(['on', 'off']),
  version,
});
export type AutomationSwitch = z.infer<typeof automationSwitchSchema>;

export const automationTestSchema = z.strictObject({ contact_id: id() });
export type AutomationTest = z.infer<typeof automationTestSchema>;
export const automationTestedSchema = z.object({ run_id: id() });

export const automationRunsQuerySchema = z.strictObject({
  state: runStateSchema.optional(),
  cursor: z.string().max(80).optional(),
});
export type AutomationRunsQuery = z.infer<typeof automationRunsQuerySchema>;

export const automationRunSchema = z.object({
  id: id(),
  contact_id: id(),
  contact_name: z.string().nullable(),
  state: runStateSchema.catch('failed'),
  end_reason: endReasonSchema.nullable().catch(null),
  next_step: z.string().nullable(),
  is_test: z.boolean(),
  started_at: instant,
  updated_at: instant,
});
export type AutomationRun = z.infer<typeof automationRunSchema>;

export const automationRunsSchema = z.object({
  items: z.array(automationRunSchema),
  next_cursor: z.string().nullable(),
});
export type AutomationRuns = z.infer<typeof automationRunsSchema>;

export const automationContactOpenSchema = z.object({ open: z.boolean() });
export const automationContactStoppedSchema = z.object({ ended: z.int().nonnegative() });
