import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import type { Job, Step } from './workflow.schemas.ts';
import { workflowSchema } from './workflow.schemas.ts';

const FILE = new URL('../../../../../../../.github/workflows/db-backup.yml', import.meta.url);

export const workflow = workflowSchema.parse(parse(readFileSync(FILE, 'utf8')));

export function jobOf(id: string): Job {
  const job = workflow.jobs[id];
  if (!job) throw new Error(`db-backup.yml has no job «${id}»`);
  return job;
}

export const nameOf = (step: Step): string => step.name || step.uses || step.run;

export function stepOf(job: string, name: string): Step {
  const step = jobOf(job).steps.find((candidate) => nameOf(candidate) === name);
  if (!step) throw new Error(`the job «${job}» has no step «${name}»`);
  return step;
}
