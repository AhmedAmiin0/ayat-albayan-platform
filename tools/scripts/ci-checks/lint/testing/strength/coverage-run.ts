import type { Change, Covered, CoverageRun, Runner } from './strength.types.ts';
import { posix } from 'node:path';
import { z } from 'zod';

/** 'Unknown' stands where there was nothing to count. */
const pct = z.object({ pct: z.number().or(z.literal('Unknown').transform(() => 0)) });
const summarySchema = z.record(z.string(), z.object({ lines: pct, branches: pct }));

/** What runs a workspace's tests, by the config in its folder; null when it has none. */
export function runnerOf(names: readonly string[]): Runner | null {
  if (names.includes('jest.config.cjs')) return 'jest';
  return names.some((name) => /^vite(?:st)?\.config\./.test(name)) ? 'vitest' : null;
}

const ARGS: Readonly<Record<Runner, (run: CoverageRun) => string[]>> = {
  vitest: ({ files, tests, out }) => [
    ...['vitest', 'run', '--coverage.enabled', '--coverage.provider=v8'],
    ...['--coverage.reporter=json-summary', `--coverage.reportsDirectory=${out}`],
    ...files.map((file) => `--coverage.include=${file}`),
    ...tests,
  ],
  jest: ({ files, tests, out }) => [
    ...['jest', '--runTestsByPath', ...tests],
    ...['--coverage', '--coverageReporters=json-summary', `--coverageDirectory=${out}`],
    ...files.map((file) => `--collectCoverageFrom=${file}`),
  ],
};

export const coverageArgs = (runner: Runner, run: CoverageRun): string[] => ARGS[runner](run);

/** Each changed file's share of tested lines and branches; one no test loads counts as 0. */
export function readSummary(json: unknown, root: string, changes: readonly Change[]): Covered[] {
  const summary = summarySchema.parse(json);
  return changes.map((change) => {
    const found = summary[posix.join(root, change.file)];
    return { ...change, lines: found?.lines.pct ?? 0, branches: found?.branches.pct ?? 0 };
  });
}
