import { posix } from 'node:path';

/** The folder of a file, the one above it and the one above that, short of the whole `src`. */
function foldersOf(file: string): string[] {
  const own = posix.dirname(file);
  const above = [posix.dirname(own), posix.dirname(posix.dirname(own))];
  return [own, ...above.filter((folder) => folder.startsWith('src/'))];
}

/** The unit's folder of a test: the folder that holds it, or that holds its `tests/`. */
export const unitOf = (test: string): string => posix.dirname(test).replace(/\/tests$/, '');

/**
 * The tests of a file's unit and of the units around it (rule 4: tests next to the code). The tests
 * that load it through some import are often half the workspace's, and say little about it.
 */
export function nearTests(files: readonly string[], tests: readonly string[]): string[] {
  const folders = new Set(files.flatMap(foldersOf));
  return tests.filter((test) => folders.has(unitOf(test)));
}
