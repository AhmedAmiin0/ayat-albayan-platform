import { globSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

/** The tests in its folder, or in `tests/` there, that import it by name or through the folder. */
function testsOf(file: string, cwd: string): string[] {
  const imports = [`/${basename(file, '.ts')}'`, "from '.'", "from '..'"];
  return globSync(`${dirname(file)}/{,tests/}*.test.ts`, { cwd }).filter((test) => {
    const text = readFileSync(join(cwd, test), 'utf8');
    return imports.some((name) => text.includes(name));
  });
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
