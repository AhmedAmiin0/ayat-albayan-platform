import { globSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

/** Tests in its folder, or in `tests/` there: those with its name, else those that import it. */
function testsOf(file: string, cwd: string): string[] {
  const name = basename(file, '.ts');
  const near = globSync(`${dirname(file)}/{,tests/}*.test.ts`, { cwd });
  const own = near.filter((test) => basename(test).startsWith(`${name}.`));
  const imports = [`/${name}'`, "from '.'", "from '..'"];
  const importing = (test: string): boolean => {
    const text = readFileSync(join(cwd, test), 'utf8');
    return imports.some((from) => text.includes(from));
  };
  return own.length > 0 ? own : near.filter(importing);
}

/**
 * The tests beside the files a mutation run names (`!` leaves out). In a workspace with much wiring
 * vitest's `related` is most of the suite, and the first run then takes longer than Stryker waits.
 */
export function testsBeside(patterns: readonly string[], cwd = process.cwd()): string[] {
  const exclude = patterns.filter((p) => p.startsWith('!')).map((p) => p.slice(1));
  const files = globSync(
    patterns.filter((p) => !p.startsWith('!')),
    { cwd, exclude },
  );
  return [...new Set(files.flatMap((file) => testsOf(file, cwd)))].sort();
}
