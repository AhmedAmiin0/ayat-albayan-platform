import { id } from '@ab/core';
import { z } from 'zod';
import { MAX_LEVELS, MAX_STEPS, stageSchema } from './automation-words.schemas';
import { treeProblem } from './step-tree';

const stepKey = z.string().trim().min(1).max(40);
/** A value holds no decimal digit of any script (campaigns plan rule 2): no price slips in. */
const noDigits = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^\P{Nd}*$/u);

const span = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('minutes'), minutes: z.int().min(5).max(43_200) }),
  z.strictObject({ kind: z.literal('until_hour'), hour: z.int().min(0).max(23) }),
]);

const param = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('first_name'), fallback: noDigits }),
  z.strictObject({ kind: z.literal('text'), value: noDigits }),
]);

const text = z.string().trim().min(1).max(1000);
const message = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('template'),
    template_key: z.string().min(1).max(120),
    params: z.record(z.string().regex(/^[1-9]\d?$/), param),
  }),
  z.strictObject({ kind: z.literal('text'), text }),
  z.strictObject({
    kind: z.literal('buttons'),
    text,
    buttons: z.array(z.string().trim().min(1).max(20)).min(1).max(3),
  }),
]);
export type AutomationMessage = z.infer<typeof message>;

export const conditionTestSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('has_tag'), tag_id: id() }),
  z.strictObject({
    kind: z.literal('field_equals'),
    field_id: id(),
    value: z.string().trim().min(1).max(200),
  }),
  z.strictObject({ kind: z.literal('stage_is'), stage: stageSchema }),
  z.strictObject({ kind: z.literal('new_client') }),
  z.strictObject({ kind: z.literal('answered') }),
]);
export type ConditionTest = z.infer<typeof conditionTestSchema>;

const waitStep = z.strictObject({ kind: z.literal('wait'), key: stepKey, span });
const sendStep = z.strictObject({ kind: z.literal('send'), key: stepKey, message });
const tagStep = z.strictObject({
  kind: z.literal('tag'),
  key: stepKey,
  op: z.enum(['add', 'remove']),
  tag_id: id(),
});
const assignStep = z.strictObject({
  kind: z.literal('assign'),
  key: stepKey,
  to: z.union([id(), z.literal('turn')]),
});
const endStep = z.strictObject({ kind: z.literal('end'), key: stepKey });
const conditionStep = z.strictObject({
  kind: z.literal('condition'),
  key: stepKey,
  test: conditionTestSchema,
  get yes() {
    return z.array(automationStepSchema).max(MAX_STEPS);
  },
  get no() {
    return z.array(automationStepSchema).max(MAX_STEPS);
  },
});

/** One step: a node of a tree that never jumps back (rule 4). */
export const automationStepSchema = z.discriminatedUnion('kind', [
  waitStep,
  sendStep,
  conditionStep,
  tagStep,
  assignStep,
  endStep,
]);
export type AutomationStep = z.infer<typeof automationStepSchema>;

/** The whole tree: at most 20 steps over 3 levels, every key once. */
export const automationStepsSchema = z
  .array(automationStepSchema)
  .max(MAX_STEPS)
  .superRefine((steps, ctx) => {
    const problem = treeProblem(steps, { steps: MAX_STEPS, levels: MAX_LEVELS });
    if (problem !== null) ctx.addIssue({ code: 'custom', message: problem });
  });
