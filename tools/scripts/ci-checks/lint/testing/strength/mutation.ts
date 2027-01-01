// Usage (repo root): node tools/scripts/ci-checks/lint/testing/strength/mutation.ts <base ref>
// Rule 14: mutation tests of what this branch changes, in every workspace that has them: new files
// whole, of an old one the changed lines. The full run is `pnpm --filter <workspace> mutation`.
// Exit 1 when one stays below its limit.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { changedSince } from './changes/changed-since.ts';
import { byWorkspace, isLogic } from './changes/logic-files.ts';
import { mutable } from './mutate/mutable.ts';
import { fit, mutateArgs } from './mutate/mutate-args.ts';
import { codeLines } from './changes/source-lines.ts';
import type { WorkspaceChanges } from './strength.types.ts';
import { configOf, patternsOf } from './mutate/stryker-config.ts';
import { writeSummary } from './summary.ts';

/** Lines of code that fit the workflow's time also in the slowest workspace (docs/57 §7.4). */
const MOST_LINES = 500;

async function picked({ workspace, changes }: WorkspaceChanges): Promise<WorkspaceChanges> {
  const files = changes.map(({ file }) => file);
  const named = mutable(await patternsOf(workspace), files);
  return { workspace, changes: changes.filter(({ file }) => named.includes(file)) };
}

function passes({ workspace, changes }: WorkspaceChanges): boolean {
  const mutate = mutateArgs(changes);
  console.log(`mutation: ${workspace}\n  ${mutate.join('\n  ')}`);
  const args = ['--filter', `./${workspace}`, 'mutation', '--mutate', mutate.join(',')];
  const env = { ...process.env, MUTATED: changes.map(({ file }) => file).join(',') };
  return spawnSync('pnpm', args, { stdio: 'inherit', env }).status === 0;
}

const linesOf = (file: string): number => codeLines(readFileSync(file, 'utf8')).size;

const changes = changedSince(process.argv[2] ?? 'origin/develop').filter((c) => isLogic(c.file));
const groups = byWorkspace(changes).filter(({ workspace }) =>
  existsSync(configOf(join(process.cwd(), workspace))),
);
const measured = (await Promise.all(groups.map(picked))).flatMap(({ workspace, changes: own }) =>
  own.map((change) => ({ ...change, file: `${workspace}/${change.file}` })),
);
const { now, later } = fit(measured, linesOf, MOST_LINES);
const results = byWorkspace(now).map((group) => ({ ...group, isGood: passes(group) }));
writeSummary('Whether the tests notice a mistake', [
  ...(measured.length === 0 ? ['No changed file has mutation tests.'] : []),
  ...results.map(({ workspace, isGood }) => `- ${workspace}: ${isGood ? 'ok' : 'add tests'}`),
  ...later.map(({ file }) => `- ${file}: too large for a pull request, the night measures it`),
]);
process.exitCode = results.every(({ isGood }) => isGood) ? 0 : 1;
