import { id } from '@ab/core';
import { z } from 'zod';
import { automationStepsSchema } from './automation-steps.schemas';
import { stageSchema } from './automation-words.schemas';

const word = z.string().trim().min(1).max(40);

const messageMatch = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('first_ever') }),
  z.strictObject({ kind: z.literal('any') }),
  z.strictObject({ kind: z.literal('has_word'), words: z.array(word).min(1).max(10) }),
]);

/** The four starts of docs/77 §8 (rule 1). */
export const automationTriggerSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('tag_added'), tag_id: id() }),
  z.strictObject({ kind: z.literal('message'), match: messageMatch }),
  z.strictObject({ kind: z.literal('stage_changed'), to: stageSchema }),
  z.strictObject({
    kind: z.literal('schedule'),
    weekdays: z.array(z.int().min(0).max(6)).min(1).max(7),
    hour: z.int().min(0).max(23),
  }),
]);
export type AutomationTrigger = z.infer<typeof automationTriggerSchema>;

/** What the editor saves; it is checked again in full at publish (publishProblems). */
export const automationDraftSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  trigger: automationTriggerSchema.nullable(),
  steps: automationStepsSchema,
  once: z.boolean(),
  include_families: z.boolean(),
  sender_key: id().nullable(),
});
export type AutomationDraft = z.infer<typeof automationDraftSchema>;
