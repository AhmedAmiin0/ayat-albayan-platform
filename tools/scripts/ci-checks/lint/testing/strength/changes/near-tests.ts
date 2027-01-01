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
 * The tests of a file's unit and of the units around it (rule 4: tests next to the code), and
 * `own`: those the branch itself writes, as a hook is often tested through the page that uses it.
 * The other tests that load a file through some import are often half the workspace's, and say
 * little about it. A file with none of these gets any one test: only a run tells which of its lines
 * hold code.
 */
export function nearTests(
  files: readonly string[],
  tests: readonly string[],
  own: readonly string[] = [],
): string[] {
  const near = (file: string): string[] => {
    const folders = foldersOf(file);
    return tests.filter((test) => folders.includes(unitOf(test)));
  };
  const found = files.map(near);
  const lost = own.length === 0 && found.some((tried) => tried.length === 0);
  const run = new Set([...found.flat(), ...own, ...(lost ? tests.slice(0, 1) : [])]);
  return tests.filter((test) => run.has(test));
}
