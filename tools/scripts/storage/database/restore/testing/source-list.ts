// Reads a list out of a package's source: this workspace does not depend on those packages, and
// a list in SQL can only be held to the code by its text.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/** The words between quotes in `export const <name> = [ … ]`; a spread stays out. */
export function listIn(file: URL, name: string): string[] {
  const source = readFileSync(file, 'utf8');
  const [, body] = new RegExp(`export const ${name} = \\[([^\\]]*)\\]`).exec(source) ?? [];
  assert.ok(body !== undefined, `${name} is no longer a list in ${file.pathname}`);
  return [...body.replaceAll(/\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map(([, word = '']) => word);
}
