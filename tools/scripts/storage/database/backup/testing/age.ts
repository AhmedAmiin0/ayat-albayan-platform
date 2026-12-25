// The real age program for the tests that prove the lock itself, with keys made on the spot.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AgeKey } from './age.types.ts';

const folder = (): string => mkdtempSync(join(tmpdir(), 'db-backup-key-'));

// An older age is no age here: it knows neither the option nor the kind of key.
const NEW_KIND = 'age -r "$(age-keygen -pq | age-keygen -y)" < /dev/null';
const works = spawnSync('sh', ['-c', NEW_KIND]).status === 0;

/** The reason to skip a test that needs the real program, or false where it is installed. */
export const NO_AGE = !works && 'age and age-keygen 1.3 or newer are not installed on this machine';

export function anAgeKey(): AgeKey {
  const file = join(folder(), 'test.key');
  assert.equal(spawnSync('age-keygen', ['-pq', '-o', file]).status, 0);
  const recipient = spawnSync('age-keygen', ['-y', file], { encoding: 'utf8' }).stdout.trim();
  return { file, recipient };
}

/** A file like owner-keys.txt with these lines under a comment. */
export function anOwnerFile(...lines: readonly string[]): string {
  const file = join(folder(), 'owner-keys.txt');
  writeFileSync(file, ['# Whose keys these are', '', ...lines, ''].join('\n'));
  return file;
}

/** What the key finds in the locked file, or undefined when it does not open it. */
export function openWith(key: AgeKey, locked: string): Buffer | undefined {
  const run = spawnSync('age', ['-d', '-i', key.file, locked], { maxBuffer: 1 << 26 });
  return run.status === 0 ? run.stdout : undefined;
}
