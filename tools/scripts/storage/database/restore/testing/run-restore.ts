// Runs one script of the restore as a step does, in a folder of its own, with stand-ins for the
// outside programs: no test reaches a database, GitHub or this checkout's own migrations.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RestoreInput, RestoreRun } from './run-restore.types.ts';

const SCRIPTS = fileURLToPath(new URL('..', import.meta.url));
const OUTSIDE =
  'age age-keygen apt-get curl docker gh node pg_dump pg_restore pnpm psql sudo'.split(' ');
const REFUSED = Object.fromEntries(OUTSIDE.map((name) => [name, 'exit 97']));

/** Where the target stands in every test: an address that must never be in the log. */
export const TARGET_URL = 'postgresql://person.ref:s3cret-pass@db.example.com:5432/postgres';

/** The database that start.sh makes: the only one that the check may touch. */
export const LOCAL_URL = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

// The arguments on one line, whatever stands in them: one call is one line of the file.
const NOTE = `printf '%s\\n' "$(printf '%s' "$CALLED $*" | tr '\\n' ' ')" >> "$TRIAL/calls"`;
const standIn = (name: string, body: string): string =>
  `#!/bin/sh\nCALLED=${name}\n${NOTE}\n${body}\n`;

function write(file: string, content: string, mode: number): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content, { mode });
}

const SIGN = { 'work/restore-folder': '' };
const filesOf = ({ sign = true, files }: RestoreInput): Record<string, string> => ({
  'migrations/.keep': '',
  outputs: '',
  ...(sign ? SIGN : {}),
  ...files,
});
const keyOf = ({ keyIn }: RestoreInput, at: (path: string) => string): Record<string, string> =>
  keyIn === undefined ? {} : { KEY: at(keyIn) };

/** `script` is a path from the restore folder: `load.sh`, `../tools.sh`. */
export function runRestore(script: string, input: RestoreInput = {}): RestoreRun {
  const folder = mkdtempSync(join(tmpdir(), 'db-restore-'));
  const at = (path: string): string => join(folder, path);
  const file = (path: string): string | undefined =>
    existsSync(at(path)) ? readFileSync(at(path), 'utf8') : undefined;
  const lines = (path: string): string[] => (file(path) ?? '').split('\n').filter(Boolean);
  for (const [name, body] of Object.entries({ ...REFUSED, ...input.programs }))
    write(at(`bin/${name}`), standIn(name, body), 0o755);
  for (const [path, content] of Object.entries(filesOf(input))) write(at(path), content, 0o644);
  const env = {
    PATH: `${at('bin')}:${process.env.PATH ?? ''}`,
    HOME: folder,
    TRIAL: folder,
    WORK: at('work'),
    COPY: at('copy'),
    PG_BIN: at('bin'),
    MIGRATIONS_DIR: at('migrations'),
    GITHUB_OUTPUT: at('outputs'),
    TARGET_URL,
    ...keyOf(input, at),
    ...input.env,
  };
  const run = spawnSync('bash', [join(SCRIPTS, script), ...(input.args ?? [])], {
    cwd: folder,
    env,
    encoding: 'utf8',
  });
  const log = `${run.stdout}${run.stderr}`;
  return {
    status: run.status,
    log,
    calls: lines('calls'),
    outputs: lines('outputs'),
    folder,
    file,
  };
}
