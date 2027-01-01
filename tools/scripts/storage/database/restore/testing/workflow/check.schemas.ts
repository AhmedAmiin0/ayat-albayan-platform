import { z } from 'zod';
import {
  jobSchema as nightJob,
  stepSchema as nightStep,
} from '../../../backup/testing/workflow/workflow.schemas.ts';

// Strict: a key that no test has looked at, as `secrets` or `continue-on-error`, stops the tests.
const stepSchema = nightStep.omit({ 'continue-on-error': true });
const jobSchema = nightJob
  .pick({ 'runs-on': true, 'timeout-minutes': true, permissions: true, env: true })
  .extend({ steps: z.array(stepSchema) });

/** What db-restore-check.yml may consist of. */
export const checkSchema = z.strictObject({
  name: z.literal('db-restore-check'),
  on: z.strictObject({ pull_request: z.strictObject({ paths: z.array(z.string()) }) }),
  permissions: nightJob.shape.permissions,
  defaults: nightJob.shape.defaults,
  concurrency: z.strictObject({ group: z.string(), 'cancel-in-progress': z.boolean() }),
  jobs: z.strictObject({ restore: jobSchema, lock: jobSchema }),
});
