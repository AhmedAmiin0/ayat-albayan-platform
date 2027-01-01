import type { CoverageRun, Runner } from '../strength.types.ts';

/** What runs a workspace's tests, by the config in its folder; null when it has none. */
export function runnerOf(names: readonly string[]): Runner | null {
  if (names.includes('jest.config.cjs')) return 'jest';
  return names.some((name) => /^vite(?:st)?\.config\./.test(name)) ? 'vitest' : null;
}

/** `--mode coverage` leaves the React Compiler out of the web builds (packages/config/vite.js). */
const ARGS: Readonly<Record<Runner, (run: CoverageRun) => string[]>> = {
  vitest: ({ files, tests, out }) => [
    ...['vitest', 'run', '--mode', 'coverage', '--coverage.enabled', '--coverage.provider=v8'],
    ...[
      '--coverage.reporter=json-summary',
      '--coverage.reporter=json',
      `--coverage.reportsDirectory=${out}`,
    ],
    ...files.map((file) => `--coverage.include=${file}`),
    ...tests,
  ],
  jest: ({ files, tests, out }) => [
    ...['jest', '--runTestsByPath', ...tests],
    ...[
      '--coverage',
      '--coverageReporters=json-summary',
      '--coverageReporters=json',
      `--coverageDirectory=${out}`,
    ],
    ...files.map((file) => `--collectCoverageFrom=${file}`),
  ],
};

export const coverageArgs = (runner: Runner, run: CoverageRun): string[] => ARGS[runner](run);
