// Runs a script of deploy/database with a stand-in for docker: no test starts a container.
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { makeKeys } from '../keys/index.ts';
import type { SetInput, SetRun } from './run-set.types.ts';
import { envLines, numberOf, SET_FOLDER } from './set.ts';

/** The number that each running part must tell: Postgres knows only the first two of its tag. */
export const NUMBERS = {
  db: numberOf('SET_POSTGRES').split('.').slice(0, 2).join('.'),
  auth: numberOf('SET_AUTH'),
  rest: numberOf('SET_REST'),
  realtime: numberOf('SET_REALTIME'),
  storage: numberOf('SET_STORAGE'),
  gateway: numberOf('SET_GATEWAY'),
};
/** What each program answers when it is asked for its own version. */
export const ANSWERS = {
  db: `postgres (PostgreSQL) ${NUMBERS.db}`,
  auth: `{"version":"v${NUMBERS.auth}","name":"GoTrue","description":"sign-in"}`,
  rest: `PostgREST ${NUMBERS.rest}`,
  realtime: `16.4.0.9 ${NUMBERS.realtime}`,
  storage: NUMBERS.storage,
  gateway: `envoy  version: 0a1b2c/${NUMBERS.gateway}/Clean/RELEASE/BoringSSL`,
};

/** A docker that does all it is asked, on a set of Postgres 17 whose live part is ready. */
export const goodDocker = (answers: Partial<typeof ANSWERS> = {}): string =>
  [
    'case "$*" in *PG_VERSION*) echo 17 ;; *to_regclass*) echo t ;;',
    `*"--entrypoint postgres "*) echo 'postgres (PostgreSQL) 17.12' ;;`,
    ...Object.entries({ ...ANSWERS, ...answers }).map(
      ([part, answer]) => `*" exec -T ${part} "*) echo '${answer}' ;;`,
    ),
    'esac',
  ].join('\n');
export const GOOD = goodDocker();

const ADDRESS = {
  api: 'http://127.0.0.1:54321',
  database: 54322,
  inside: 'http://10.254.54.10:8000',
};
const keysText = (): string =>
  Object.entries(makeKeys(ADDRESS).env)
    .map(([name, value]) => `${name}=${value}\n`)
    .join('');

const USUAL: Required<Omit<SetInput, 'dataMode'>> & SetInput = {
  docker: GOOD,
  programs: {},
  files: {},
  args: [],
  env: {},
  keys: (text) => text,
  keysMode: 0o600,
};

export function runSet(script: string, input: SetInput = {}): SetRun {
  const { docker, programs, files, args, env, keys, keysMode, dataMode } = { ...USUAL, ...input };
  const folder = mkdtempSync(join(tmpdir(), 'database-set-'));
  const at = (name: string): string => join(folder, name);
  const text = keys(keysText());
  writeFileSync(at('keys.env'), text);
  spawnSync('chmod', [keysMode.toString(8), at('keys.env')]);
  writeFileSync(at('calls'), '');
  if (dataMode !== undefined) {
    mkdirSync(at('data'));
    chmodSync(at('data'), dataMode);
  }
  const standIns = { docker: `echo "$*" >> "$TRIAL/calls"\n${docker}`, sleep: '', ...programs };
  for (const [name, body] of Object.entries(standIns))
    writeFileSync(at(name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(at(name)), { recursive: true });
    writeFileSync(at(name), content);
  }
  const { status, stdout, stderr } = spawnSync('bash', [join(SET_FOLDER, script), ...args], {
    cwd: folder,
    env: {
      PATH: `${folder}:${process.env.PATH ?? ''}`,
      TRIAL: folder,
      SET_KEYS: at('keys.env'),
      SET_DATA: at('data'),
      ...env,
    },
    encoding: 'utf8',
  });
  const calls = readFileSync(at('calls'), 'utf8').split('\n').filter(Boolean);
  return {
    status,
    log: `${stdout}${stderr}`,
    calls,
    keys: envLines(text),
    data: at('data'),
    trial: folder,
  };
}
