// Starts one of the programs the way the scripts do: with tsx, in a folder of its own.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Started, StartInput } from './start.types.ts';

const RESTORE = fileURLToPath(new URL('../..', import.meta.url));

/** A new folder with these files in it. */
export function folderOf(files: Readonly<Record<string, string>>): string {
  const folder = mkdtempSync(join(tmpdir(), 'db-restore-'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(folder, name), content);
  return folder;
}

/** `program` is a path inside the restore folder: `plan/cli.ts`. */
export function start(program: string, { args = [], env, input }: StartInput = {}): Started {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    ['--import', 'tsx', resolve(RESTORE, program), ...args],
    { cwd: RESTORE, env: { PATH: process.env.PATH, ...env }, input, encoding: 'utf8' },
  );
  return { status, lines: stdout.split('\n').slice(0, -1), log: `${stdout}${stderr}` };
}
