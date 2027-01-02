import { globSync } from 'node:fs';
import { basename, dirname } from 'node:path';

/**
 * Red without a mistake: one that measures time, on a machine shared by several runs, and one that
 * reads a migration, in the copy of a single workspace that Stryker runs.
 */
const isUnfit = (test: string): boolean => /\.(timing|migration)\.test\.ts$/.test(test);

/** All tests in the closest folder (or `tests/` there) that has some. */
function near(file: string, cwd: string, folder = dirname(file)): string[] {
  const tests = globSync(`${folder}/{,tests/}*.test.ts`, { cwd }).filter((test) => !isUnfit(test));
  return tests.length > 0 || folder === '.' ? tests : near(file, cwd, dirname(folder));
}

/** Of those, the ones carrying its name; without any, all. */
function testsOf(file: string, cwd: string): string[] {
  const tests = near(file, cwd);
  const own = tests.filter((test) => basename(test).startsWith(`${basename(file, '.ts')}.`));
  return own.length > 0 ? own : tests;
}

const eachOnce = (tests: readonly string[]): string[] => [...new Set(tests)].sort();

/** The files that patterns name, read as Stryker does: `!` leaves out, a later one takes in. */
function named(patterns: readonly string[], cwd: string): string[] {
  const files = new Set<string>();
  for (const pattern of patterns) {
    const found = globSync(pattern.replace(/^!/, ''), { cwd });
    found.forEach((file) => (pattern.startsWith('!') ? files.delete(file) : files.add(file)));
  }
  return [...files];
}

/**
 * The tests beside the files a mutation run names. In a workspace with much wiring vitest's
 * `related` is most of the suite, and the first run then takes longer than Stryker waits.
 */
export function testsBeside(patterns: readonly string[], cwd = process.cwd()): string[] {
  return eachOnce(named(patterns, cwd).flatMap((file) => testsOf(file, cwd)));
}

/**
 * The tests of one run: with the files of a pull request (`MUTATED`, set by the changed files'
 * run), those of their folders alone. A mistake in a line that runs as its file loads, such as a
 * pattern, is tried on every test of the run: with those of all patterns one that no test notices
 * takes minutes, and ends as a timeout, which counts as noticed.
 */
export function testsOfRun(
  patterns: readonly string[],
  files = process.env.MUTATED,
  cwd = process.cwd(),
): string[] {
  if (!files) return testsBeside(patterns, cwd);
  return eachOnce(files.split(',').flatMap((file) => near(file, cwd)));
}
