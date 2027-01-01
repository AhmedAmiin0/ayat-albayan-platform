// Plays one job of the workflow as GitHub would: which steps run, which are skipped, is it red.
import { condition, render } from '../expression.ts';
import type { Scope, Value } from '../expression.types.ts';
import type { Night, NightResult, Outcome } from './night.types.ts';
import type { Job, Step } from '../workflow.schemas.ts';
import { nameOf } from '../workflow.ts';

const entries = Object.entries;

function pathsOf(night: Night): Record<string, Value> {
  const needs = entries(night.needs ?? {});
  return Object.fromEntries(
    needs.map(([path, value]) => [`needs.${path.replace('.', '.outputs.')}`, value]),
  );
}

function outcomeOf(step: Step, scope: Scope, night: Night): Outcome {
  if (!condition(step.if, scope)) return 'skipped';
  return night.breaks?.includes(nameOf(step)) ? 'failure' : 'success';
}

/** A step leaves its outcome, and its outputs unless it was skipped. */
function leave({ id }: Step, outcome: Outcome, seen: { scope: Scope; night: Night }): void {
  if (id === undefined) return;
  const { paths } = seen.scope;
  paths[`steps.${id}.outcome`] = outcome;
  if (outcome === 'skipped') return;
  const told = entries(seen.night.tells ?? {}).filter(([path]) => path.startsWith(`${id}.`));
  for (const [path, value] of told) paths[`steps.${path.replace('.', '.outputs.')}`] = value;
}

export function play(job: Job, night: Night): NightResult {
  const scope: Scope = { paths: pathsOf(night), failed: false, cancelled: false };
  for (const [name, value] of entries(job.env)) scope.paths[`env.${name}`] = render(value, scope);
  const outcomes: Record<string, Outcome> = {};
  for (const step of job.steps) {
    const outcome = outcomeOf(step, scope, night);
    outcomes[nameOf(step)] = outcome;
    leave(step, outcome, { scope, night });
    scope.failed ||= outcome === 'failure' && !step['continue-on-error'];
  }
  const outputs = entries(job.outputs).map(([name, value]) => [name, render(value, scope)]);
  return { outcomes, red: scope.failed, outputs: Object.fromEntries(outputs) };
}

/** Does the job start at all, after jobs that told `needs`? */
export const starts = (job: Job, night: Night, over: Partial<Scope> = {}): boolean =>
  condition(job.if, { paths: pathsOf(night), failed: false, cancelled: false, ...over });
