import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readLocalStatus } from './index.ts';

const SCRIPT = fileURLToPath(new URL('../write-local-env.mjs', import.meta.url));
const STATUS = {
  API_URL: 'http://127.0.0.1:54321',
  ANON_KEY: 'public-key',
  JWT_SECRET: 'shared-word',
  SERVICE_ROLE_KEY: 'service-key',
  DB_URL: 'postgresql://postgres:word@127.0.0.1:54322/postgres',
};
const ENV_FILES = [
  'apps/api/.env',
  'apps/staff-web/.env.local',
  'apps/family-web/.env.local',
  'e2e/.env',
];

/** A folder with a stand-in for pnpm that answers as the CLI does, with words before the JSON. */
function trial(status: object) {
  const folder = mkdtempSync(join(tmpdir(), 'local-status-'));
  const answer = `Stopped services: [studio]\n${JSON.stringify({ ...status, STUDIO_URL: 'x' })}`;
  writeFileSync(join(folder, 'answer'), answer);
  writeFileSync(join(folder, 'calls'), '');
  const body = `#!/bin/sh\necho "$*" >> "${folder}/calls"\ncat "${folder}/answer"\n`;
  writeFileSync(join(folder, 'pnpm'), body, { mode: 0o755 });
  const file = join(folder, 'status.json');
  writeFileSync(file, JSON.stringify(status));
  const calls = (): string => readFileSync(join(folder, 'calls'), 'utf8');
  return { folder, file, calls, env: { PATH: `${folder}:${process.env.PATH ?? ''}` } };
}

test('without the variable the CLI is asked, with the same command as always', () => {
  const { env, calls } = trial(STATUS);
  assert.deepEqual(readLocalStatus(env), STATUS);
  assert.equal(calls(), '--silent --filter @ab/db exec supabase status -o json\n');
});

test('with the variable that file is read and the CLI is not called', () => {
  const { env, file, calls } = trial(STATUS);
  assert.deepEqual(readLocalStatus({ ...env, SUPABASE_STATUS_FILE: file }), STATUS);
  assert.equal(calls(), '');
});

for (const missing of Object.keys(STATUS))
  test(`an answer without ${missing}: the error names it and tells no other value`, () => {
    const { env, file } = trial({ ...STATUS, [missing]: undefined });
    for (const from of [env, { ...env, SUPABASE_STATUS_FILE: file }])
      assert.throws(
        () => readLocalStatus(from),
        ({ message }: Error) =>
          message.includes(missing) && !Object.values(STATUS).some((v) => message.includes(v)),
      );
  });

/** The four files of `pnpm env:local`, from the file SUPABASE_STATUS_FILE names or from the CLI. */
function written(status: object, byFile: boolean): string[] {
  const { folder, file, env } = trial(status);
  for (const path of ENV_FILES) mkdirSync(join(folder, path, '..'), { recursive: true });
  const from = byFile ? { SUPABASE_STATUS_FILE: file } : {};
  const run = spawnSync(process.execPath, [SCRIPT], {
    cwd: folder,
    env: { ...env, ...from },
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  return ENV_FILES.map((path) => readFileSync(join(folder, path), 'utf8'));
}

test('pnpm env:local writes the same four files from both, the public key not to e2e', () => {
  const byCli = written(STATUS, false);
  assert.deepEqual(written(STATUS, true), byCli);
  const [api = '', staff = '', , e2e] = byCli;
  assert.match(api, /^SUPABASE_JWT_SECRET=shared-word$/m);
  assert.match(staff, /^VITE_SUPABASE_ANON_KEY=public-key$/m);
  assert.equal(
    e2e,
    `SUPABASE_URL=${STATUS.API_URL}\nSUPABASE_SERVICE_ROLE_KEY=service-key\nDATABASE_URL=${STATUS.DB_URL}\n`,
  );
});

test('the new key and the address inside go to the api alone', () => {
  const inside = {
    SUPABASE_SECRET_KEY: 'new-key',
    SUPABASE_ROWS_URL: 'http://10.254.54.10:8000',
  };
  const [api = '', ...others] = written({ ...STATUS, ...inside }, true);
  const [before = '', ...othersBefore] = written(STATUS, true);
  assert.equal(
    api,
    before.replace(
      /^(SUPABASE_SERVICE_ROLE_KEY=.*\n)/m,
      '$1SUPABASE_SECRET_KEY=new-key\nSUPABASE_ROWS_URL=http://10.254.54.10:8000\n',
    ),
  );
  assert.deepEqual(others, othersBefore);
});

test('the new keys that the CLI tells under its own names change no file', () => {
  const told = { ...STATUS, PUBLISHABLE_KEY: 'sb_publishable_x', SECRET_KEY: 'sb_secret_x' };
  assert.deepEqual(written(told, false), written(STATUS, false));
});
