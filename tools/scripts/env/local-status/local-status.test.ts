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

test('pnpm env:local writes the same four files from both, the public key not to e2e', () => {
  const written = [true, false].map((byFile) => {
    const { folder, file, env } = trial(STATUS);
    for (const path of ENV_FILES) mkdirSync(join(folder, path, '..'), { recursive: true });
    const from = byFile ? { SUPABASE_STATUS_FILE: file } : {};
    const run = spawnSync(process.execPath, [SCRIPT], {
      cwd: folder,
      env: { ...env, ...from },
      encoding: 'utf8',
    });
    assert.equal(run.status, 0, run.stderr);
    return ENV_FILES.map((path) => readFileSync(join(folder, path), 'utf8'));
  });
  assert.deepEqual(written[0], written[1]);
  const [api = '', staff = '', , e2e] = written[0] ?? [];
  assert.match(api, /^SUPABASE_JWT_SECRET=shared-word$/m);
  assert.match(staff, /^VITE_SUPABASE_ANON_KEY=public-key$/m);
  assert.equal(
    e2e,
    `SUPABASE_URL=${STATUS.API_URL}\nSUPABASE_SERVICE_ROLE_KEY=service-key\nDATABASE_URL=${STATUS.DB_URL}\n`,
  );
});
