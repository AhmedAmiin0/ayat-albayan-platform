// Usage (repo root): node tools/scripts/ci-checks/lint/testing/strength/coverage.ts <base ref>
// Rule 14: runs the tests near the logic files this branch changes and measures those files.
// Exit 1 when a new file is below 90 % of its lines or 80 % of its branches, or a test is red.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changedSince } from './changed.ts';
import { coverageArgs, readSummary, runnerOf } from './coverage-run.ts';
import { judge } from './judge.ts';
import { byWorkspace, isLogic } from './logic-files.ts';
import { nearTests } from './near-tests.ts';
import { report } from './report.ts';
import type { WorkspaceFiles } from './strength.types.ts';

const root = process.cwd();
const changes = changedSince(process.argv[2] ?? 'origin/develop').filter((c) => isLogic(c.file));

const testsIn = (workspace: string): string[] =>
  execFileSync('git', ['ls-files', 'src/**.test.ts', 'src/**.test.tsx'], {
    cwd: workspace,
    encoding: 'utf8',
  })
    .split('\n')
    .filter((file) => file !== '');

function measure({ workspace, files }: WorkspaceFiles): { green: boolean; json: unknown } {
  const runner = runnerOf(readdirSync(workspace));
  const tests = nearTests(files, testsIn(workspace));
  if (runner === null || tests.length === 0) return { green: true, json: {} };
  const out = mkdtempSync(join(tmpdir(), 'coverage-'));
  const args = ['exec', ...coverageArgs(runner, { files, tests, out })];
  const { status } = spawnSync('pnpm', args, { cwd: workspace, stdio: 'inherit' });
  const summary = join(out, 'coverage-summary.json');
  const json: unknown = existsSync(summary) ? JSON.parse(readFileSync(summary, 'utf8')) : {};
  return { green: status === 0, json };
}

const runs = byWorkspace(changes.map((c) => c.file)).map((group) => {
  const { green, json } = measure(group);
  const own = changes.filter((c) => c.file.startsWith(`${group.workspace}/`));
  return { green, rows: readSummary(json, root, own) };
});
const rows = runs.flatMap((run) => run.rows);
const text = report(rows).join('\n');

console.log(text);
const page = process.env.GITHUB_STEP_SUMMARY;
if (page !== undefined) appendFileSync(page, `### Tested share of the changed files\n\n${text}\n`);
const failed = runs.some((run) => !run.green) || rows.some((row) => judge(row) === 'fail');
process.exitCode = failed ? 1 : 0;
