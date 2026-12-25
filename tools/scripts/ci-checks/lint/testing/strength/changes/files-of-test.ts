import { posix } from 'node:path';
import { unitOf } from './near-tests.ts';

const SOURCE = /(?<!\.test)\.ts$/;

/**
 * The source files a test is about: those it is named after, else all of its unit's folder. One
 * named after a deleted file is about nothing that is left.
 */
export function filesOfTest(
  test: string,
  tracked: readonly string[],
  deleted: readonly string[] = [],
): string[] {
  const folder = unitOf(test);
  const name = posix.basename(test);
  const unit = [...tracked, ...deleted].filter(
    (file) => posix.dirname(file) === folder && SOURCE.test(file),
  );
  const own = unit.filter((file) => name.startsWith(`${posix.basename(file, '.ts')}.`));
  return (own.length > 0 ? own : unit).filter((file) => !deleted.includes(file));
}
