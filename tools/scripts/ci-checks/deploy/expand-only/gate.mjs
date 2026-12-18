// guard:expand-only: every migration a branch adds only expands the schema, because the API copies
// still on the old code serve against it while a deploy rolls (docs/09 «Migrations and the rolling
// deploy»). A migration the base branch already has is never read again, so there is no baseline.
// Usage: [GUARD_BASE=<base checkout>] node tools/scripts/ci-checks/deploy/expand-only/gate.mjs
import { pathToFileURL } from 'node:url';
import { baseCommit, gitIn, readAt } from '../../comment-only/git.mjs';
import { FAILING, verdict } from './check.mjs';
import { reportLines } from './report.mjs';

const DIR = 'packages/db/supabase/migrations';
const TAG = 'guard:expand-only';

const migrations = (git, rev) =>
  git('ls-tree', '--name-only', rev, `${DIR}/`)
    .split('\n')
    .filter((path) => path.endsWith('.sql'));

/** Migration paths at HEAD that the base commit does not have (a rename counts as added). */
export function addedMigrations(git, base) {
  const before = new Set(migrations(git, base));
  return migrations(git, 'HEAD').filter((path) => !before.has(path));
}

/** Runs the gate; returns the exit code. */
export function gate({ env, cwd, log }) {
  const git = gitIn(cwd);
  const base = baseCommit(git, env.GUARD_BASE);
  const files = addedMigrations(git, base);
  const checked = files.map((file) => ({ file, v: verdict(readAt(git, 'HEAD', file)) }));
  checked.flatMap(({ file, v }) => reportLines(file, v)).forEach((line) => log(line));
  const failing = checked.filter(({ v }) => FAILING.has(v.state)).length;
  log(`${TAG}: ${files.length} added migrations against ${base.slice(0, 12)}: ${failing} failing.`);
  return failing === 0 ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = gate({ env: process.env, cwd: process.cwd(), log: console.log });
}
