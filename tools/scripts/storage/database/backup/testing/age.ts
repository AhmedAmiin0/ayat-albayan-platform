// The real age program for the tests that prove the lock itself, with keys made on the spot.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AgeKey } from './age.types.ts';

const absent = ['age', 'age-keygen'].some((name) => spawnSync(name, ['--version']).error);

/** The reason to skip a test that needs the real program, or false where it is installed. */
export const NO_AGE = absent && 'age and age-keygen are not installed on this machine';

export function anAgeKey(): AgeKey {
  const file = join(mkdtempSync(join(tmpdir(), 'db-backup-key-')), 'test.key');
  assert.equal(spawnSync('age-keygen', ['-o', file]).status, 0);
  const recipient = spawnSync('age-keygen', ['-y', file], { encoding: 'utf8' }).stdout.trim();
  return { file, recipient };
}

/** What the key finds in the locked file, or undefined when it does not open it. */
export function openWith(key: AgeKey, locked: string): Buffer | undefined {
  const run = spawnSync('age', ['-d', '-i', key.file, locked], { maxBuffer: 1 << 26 });
  return run.status === 0 ? run.stdout : undefined;
}
