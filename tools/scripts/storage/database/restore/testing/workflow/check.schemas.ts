import { z } from 'zod';

const texts = z.record(z.string(), z.coerce.string()).default({});

// Strict: a key that no test has looked at, as `secrets` or `continue-on-error`, stops the tests.
const stepSchema = z.strictObject({
  name: z.string().default(''),
  if: z.string().optional(),
  uses: z.string().default(''),
  run: z.string().default(''),
  with: texts,
});

const jobSchema = z.strictObject({
  'runs-on': z.string(),
  'timeout-minutes': z.number(),
  env: texts,
  steps: z.array(stepSchema),
});

/** What db-restore-check.yml may consist of. */
export const checkSchema = z.strictObject({
  name: z.literal('db-restore-check'),
  on: z.strictObject({ pull_request: z.strictObject({ paths: z.array(z.string()) }) }),
  permissions: texts,
  defaults: z.strictObject({ run: z.strictObject({ shell: z.string() }) }).optional(),
  concurrency: z.strictObject({ group: z.string(), 'cancel-in-progress': z.boolean() }),
  jobs: z.strictObject({ restore: jobSchema }),
});
