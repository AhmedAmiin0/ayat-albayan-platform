// Usage (repo root): node tools/scripts/ci-checks/lint/testing/strength/coverage.ts <base ref>
// Rule 14: runs the tests near the logic files this branch changes, and the tests it writes itself,
// and measures those files.
// Exit 1 when a new file is below 90 % of its lines or 80 % of its branches, when less than 90 % of
// an old file's changed lines are tested, or when a test is red.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changedSince } from './changes/changed-since.ts';
import { testsSince } from './changes/tests-since.ts';
import { coverageArgs, runnerOf } from './cover/coverage-run.ts';
import { judge } from './cover/judge.ts';
import { byWorkspace, isLogic } from './changes/logic-files.ts';
import { writeSummary } from './summary.ts';
import { nearTests } from './changes/near-tests.ts';
import { readCoverage } from './cover/read-coverage.ts';
import { report } from './cover/report.ts';
import type { Covered, WorkspaceChanges } from './strength.types.ts';

interface Measured {
  isGreen: boolean;
  rows: Covered[];
}

const root = process.cwd();
const base = process.argv[2] ?? 'origin/develop';
const changes = changedSince(base).filter((c) => isLogic(c.file));
const written = testsSince(base);

const testsIn = (workspace: string): string[] =>
  execFileSync('git', ['ls-files', 'src/**.test.ts', 'src/**.test.tsx'], {
    cwd: workspace,
    encoding: 'utf8',
  })
    .split('\n')
    .filter((file) => file !== '');

/** Those of a workspace, named from its folder. */
const named = (files: readonly string[], workspace: string): string[] =>
  files.flatMap((file) =>
    file.startsWith(`${workspace}/`) ? [file.slice(workspace.length + 1)] : [],
  );

const runs = (cwd: string, args: readonly string[]): boolean =>
  spawnSync('pnpm', ['exec', ...args], { cwd, stdio: 'inherit' }).status === 0;

const read = (path: string): unknown =>
  existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};

function measure({ workspace, changes: own }: WorkspaceChanges): Measured {
  const folder = join(root, workspace);
  const runner = runnerOf(readdirSync(workspace));
  const files = own.map(({ file }) => file);
  const tests = nearTests(files, testsIn(workspace), named(written, workspace));
  const out = mkdtempSync(join(tmpdir(), 'coverage-'));
  const args = runner === null || tests.length === 0 ? null : { files, tests, out };
  const isGreen = args === null || runs(workspace, coverageArgs(runner ?? 'vitest', args));
  const summary = read(join(out, 'coverage-summary.json'));
  const map = read(join(out, 'coverage-final.json'));
  const rows = readCoverage({ summary, map }, folder, own);
  return { isGreen, rows: rows.map((row) => ({ ...row, file: `${workspace}/${row.file}` })) };
}

const measured = byWorkspace(changes).map(measure);
const rows = measured.flatMap((run) => run.rows);
writeSummary('Tested share of the changed files', report(rows));
const failed = measured.some((run) => !run.isGreen) || rows.some((row) => judge(row) === 'fail');
process.exitCode = failed ? 1 : 0;
