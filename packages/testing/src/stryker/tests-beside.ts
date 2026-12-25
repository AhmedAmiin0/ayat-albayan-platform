import { globSync } from 'node:fs';
import { basename, dirname } from 'node:path';

/** Tests carrying its name; else all in the closest folder (or `tests/` there) that has some. */
function testsOf(file: string, cwd: string, folder = dirname(file)): string[] {
  const near = globSync(`${folder}/{,tests/}*.test.ts`, { cwd });
  const own = near.filter((test) => basename(test).startsWith(`${basename(file, '.ts')}.`));
  if (own.length > 0) return own;
  return near.length > 0 || folder === '.' ? near : testsOf(file, cwd, dirname(folder));
}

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
  return [...new Set(named(patterns, cwd).flatMap((file) => testsOf(file, cwd)))].sort();
}
