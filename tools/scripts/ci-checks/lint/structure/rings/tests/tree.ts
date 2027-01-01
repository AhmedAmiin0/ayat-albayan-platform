import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { TestContext } from 'node:test';

export const SRC = 'apps/api/src';

/** A checkout with these files in the api's `src`; gone when the test ends. */
export function tree(t: TestContext, files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'rings-'));
  t.after(() => rmSync(root, { recursive: true }));
  const all = {
    'tsconfig.base.json': '{"compilerOptions":{"paths":{"@/*":["${configDir}/src/*"]}}}',
    'apps/api/tsconfig.json': '{"extends":"../../tsconfig.base.json"}',
    ...Object.fromEntries(Object.entries(files).map(([f, text]) => [`${SRC}/${f}`, text])),
  };
  for (const [file, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}
