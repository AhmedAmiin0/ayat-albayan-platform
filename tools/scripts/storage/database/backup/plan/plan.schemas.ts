import { z } from 'zod';

const at = z.iso.datetime({ offset: true });

export const storeSchema = z.enum(['github', 'minio', 'second']);
/** GitHub is not one of them: its copy is a file of the run that made the dump. */
export const privateStoreSchema = storeSchema.exclude(['github']);
const stepKeySchema = z.enum(['dump', ...storeSchema.options, 'compare']);
const actionSchema = z.enum(['dump', 'refill', 'none']);
/** What may start a copy. A run of any other kind in the list is not ours. */
const eventSchema = z.enum(['schedule', 'workflow_dispatch']);

/** The workflow's step names. The plan finds them in older runs: a renamed step loses its past. */
export const STEPS = z.record(stepKeySchema, z.string()).readonly().decode({
  dump: 'Dump and encrypt',
  github: 'Keep the encrypted copy',
  minio: 'Copy to MinIO',
  second: 'Copy to the second company',
  compare: 'Compare the restored copy',
});

/** The job that restores the copy of its own run; `compare` is a step of it. */
export const RESTORE_JOB = 'restore';

/** The name of a run's last job, which is where the database's size is remembered. */
export const SIZE_JOB = /^database size: (\d+) MB$/;

const runSchema = z.object({
  id: z.number().int().positive(),
  event: eventSchema,
  status: z.string().nullable(),
  created_at: at,
});

const stepSchema = z.object({
  name: z.string(),
  conclusion: z.string().nullable(),
  completed_at: at.nullable(),
});

/** A job that was skipped, or still waits for a machine, has no steps. */
const jobSchema = z.object({
  run_id: z.number().int().positive(),
  name: z.string(),
  conclusion: z.string().nullable(),
  started_at: at.nullable(),
  steps: z.array(stepSchema),
});

/** What facts.sh gathered: our own runs of the workflow and the jobs of every attempt. */
export const backupFactsSchema = z.object({ runs: z.array(runSchema), jobs: z.array(jobSchema) });

/** A tick of a person who starts the run by hand; a planned start leaves it empty. */
const askedSchema = z
  .enum(['true', 'false', ''])
  .default('')
  .transform((asked) => asked === 'true');

/** The run that asks, from the job's environment. */
export const selfSchema = z
  .object({
    RUN_ID: z.coerce.number().int().positive(),
    EVENT: eventSchema,
    NOW: at.default(() => new Date().toISOString()),
    RESTORE_TEST: askedSchema,
  })
  .transform(({ RUN_ID, EVENT, NOW, RESTORE_TEST }) => ({
    run: RUN_ID,
    event: EVENT,
    now: Date.parse(NOW),
    restoreTest: RESTORE_TEST,
  }));

export type Store = z.infer<typeof storeSchema>;
export type PrivateStore = z.infer<typeof privateStoreSchema>;
export type StepKey = z.infer<typeof stepKeySchema>;
export type Action = z.infer<typeof actionSchema>;
export type Step = z.infer<typeof stepSchema>;
export type Job = z.infer<typeof jobSchema>;
export type BackupFacts = z.infer<typeof backupFactsSchema>;
export type Self = z.output<typeof selfSchema>;
