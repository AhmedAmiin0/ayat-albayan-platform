import { z } from 'zod';

const text = z.union([z.string(), z.number(), z.boolean()]).transform(String);
const texts = z.record(z.string(), text).default({});

/** Strict: a key that no test has looked at yet stops the tests. */
export const stepSchema = z.strictObject({
  name: z.string().default(''),
  id: z.string().optional(),
  if: z.string().optional(),
  uses: z.string().default(''),
  run: z.string().default(''),
  with: texts,
  env: texts,
  'continue-on-error': z.boolean().default(false),
  'timeout-minutes': z.number().optional(),
});

export const jobSchema = z.strictObject({
  name: z.string().optional(),
  needs: z
    .union([z.string(), z.array(z.string())])
    .transform((needs) => [needs].flat())
    .default([]),
  if: z.string().optional(),
  'runs-on': z.string(),
  environment: z.string().optional(),
  permissions: texts,
  'timeout-minutes': z.number(),
  defaults: z.strictObject({ run: z.strictObject({ shell: z.string() }) }).optional(),
  outputs: texts,
  env: texts,
  steps: z.array(stepSchema),
});

export const workflowSchema = z.strictObject({
  name: z.string(),
  on: z.record(z.string(), z.unknown()),
  permissions: texts,
  concurrency: z.strictObject({ group: z.string(), 'cancel-in-progress': z.boolean() }),
  jobs: z.record(z.string(), jobSchema),
});

export type Step = z.output<typeof stepSchema>;
export type Job = z.output<typeof jobSchema>;
