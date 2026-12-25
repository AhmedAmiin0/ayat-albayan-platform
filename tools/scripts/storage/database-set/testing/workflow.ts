// database-set.yml as the tests read it: the text, and what it says.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { workflowSchema } from '../../database/backup/testing/workflow/workflow.schemas.ts';
import { ROOT } from './set.ts';

export const readWorkflow = (file: string): string =>
  readFileSync(`${ROOT}.github/workflows/${file}`, 'utf8');

export const text = readWorkflow('database-set.yml');
export const workflow = workflowSchema.parse(parse(text));
export const { steps, env, ...job } = workflow.jobs.night ?? assert.fail('no job «night»');

export function indexOf(part: string): number {
  const at = steps.findIndex(
    ({ name, run, uses }) => `${name}\n${run}`.includes(part) || uses.includes(part),
  );
  assert.notEqual(at, -1, part);
  return at;
}
export const stepWith = (part: string) => steps[indexOf(part)] ?? assert.fail(part);
