import { posix } from 'node:path';
import { unitOf } from './near-tests.ts';

const SOURCE = /(?<!\.test)\.ts$/;

/**
 * The source files a test is about: those it is named after, else all of its unit's folder. `gone`
 * has the files that left their place, with the new one (null: deleted).
 */
export function filesOfTest(
  test: string,
  tracked: readonly string[],
  gone: ReadonlyMap<string, string | null> = new Map(),
): string[] {
  const folder = unitOf(test);
  const name = posix.basename(test);
  const unit = [...new Set([...tracked, ...gone.keys()])].filter(
    (file) => posix.dirname(file) === folder && SOURCE.test(file),
  );
  const own = unit.filter((file) => name.startsWith(`${posix.basename(file, '.ts')}.`));
  return (own.length > 0 ? own : unit).flatMap(
    (file) => gone.get(file) ?? (gone.has(file) ? [] : [file]),
  );
}
