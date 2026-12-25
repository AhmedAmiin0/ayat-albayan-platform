// db-backup.yml, step «Decide»: what does this start do?
// Usage: node tools/scripts/storage/database/backup/plan/cli.ts <folder>
// <folder> holds runs.json and jobs.json from facts.sh; RUN_ID, EVENT, RESTORE_TEST (true when a
// person asked for that test) and, for a try, NOW come from the environment. Prints one name=value
// line for each output of the job.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type BackupFacts,
  backupFactsSchema,
  type Plan,
  type Self,
  selfSchema,
  verdict,
} from './index.ts';

const load = createRequire(import.meta.url);

/** On a wrong list every start would find no copy and dump again, until the traffic is used up. */
const isListed = ({ runs }: BackupFacts, self: Self): boolean =>
  self.event === 'workflow_dispatch' || runs.some(({ id }) => id === self.run);

const outputs = ({ run: from, stores, week, ...plan }: Plan): string[] =>
  Object.entries({
    action: plan.action,
    run: from,
    stores: stores.join(' '),
    late: plan.late,
    test: plan.test,
    week_mb: week?.mb,
    week_hours: week?.hours,
    reason: plan.reason,
  }).map(([name, value]) => `${name}=${String(value ?? '')}`);

export function run(dir: string, env: Record<string, string | undefined>): string[] {
  const read = (name: string): unknown => load(resolve(dir, `${name}.json`));
  const facts = backupFactsSchema.parse({ runs: read('runs'), jobs: read('jobs') });
  const self = selfSchema.parse(env);
  if (!isListed(facts, self))
    throw new Error('this run is not in the list of runs that was read, so the list is not whole');
  return outputs(verdict(facts, self));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dir = ''] = process.argv.slice(2);
  for (const line of run(dir, process.env)) console.log(line);
}
