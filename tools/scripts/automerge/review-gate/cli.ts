// Last step of claude-code-review.yml: a run that reviewed nothing must not be green.
// Usage: node tools/scripts/automerge/review-gate/cli.ts <dir>
// <dir> holds issues.json and pulls.json, the PR's comments as the job gathered them with gh;
// EXECUTION_FILE, STARTED and REVIEWER come from the environment. Prints one error per reason.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { envSchema, factsSchema, missing } from './gate/index.ts';

const NOT_STARTED =
  'the review did not start. A PR that changes claude-code-review.yml, or whose copy of it is ' +
  "not develop's, cannot be reviewed by it: update the branch from develop, or review it by hand";

const load: (path: string) => unknown = createRequire(import.meta.url);

function reasons(dir: string, env: Record<string, string | undefined>): string[] {
  const { EXECUTION_FILE: log, STARTED: started, REVIEWER: reviewer } = envSchema.parse(env);
  if (log === '') return [NOT_STARTED];
  const [issues, pulls] = ['issues.json', 'pulls.json'].map((name) => load(join(dir, name)));
  return missing(factsSchema.parse({ log: load(log), issues, pulls, started, reviewer }));
}

export const run = (dir: string, env: Record<string, string | undefined>): string[] =>
  reasons(dir, env).map((reason) => `::error title=Not reviewed::${reason}`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dir = ''] = process.argv.slice(2);
  const errors = run(dir, process.env);
  for (const line of errors) console.log(line);
  process.exitCode = errors.length > 0 ? 1 : 0;
}
