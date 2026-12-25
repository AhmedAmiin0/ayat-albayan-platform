import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { envLines, ROOT, setFile } from '../../testing/set.ts';
import { localStatusSchema } from '../../../../env/local-status/index.ts';
import { signingListSchema } from '../make-keys/index.ts';

const CLI = fileURLToPath(new URL('../cli.ts', import.meta.url));
const listOf = (text: string): unknown => JSON.parse(text.replace(/^'|'$/g, ''));

function run(folder: string, more: Readonly<Record<string, string>> = {}) {
  const {
    status: code,
    stdout,
    stderr,
  } = spawnSync(process.execPath, ['--import', 'tsx', CLI, folder], {
    cwd: join(ROOT, 'tools/scripts'),
    env: { PATH: process.env.PATH, ...more },
    encoding: 'utf8',
  });
  return { code, lines: stdout.split('\n').filter(Boolean), log: `${stdout}${stderr}` };
}
const newFolder = (): string => mkdtempSync(join(tmpdir(), 'database-set-'));

test('cli refuses a folder inside the checkout, and a call without one', () => {
  for (const folder of [ROOT, join(ROOT, 'deploy/database'), '']) {
    const { code, log } = run(folder);
    assert.equal(code, 1);
    assert.match(log, /outside the checkout/);
  }
});

test('cli writes its files for their owner alone, and they agree', () => {
  const folder = newFolder();
  assert.equal(run(folder).code, 0);
  const read = (name: string): string => readFileSync(join(folder, name), 'utf8');
  for (const name of ['keys.env', 'status.json', 'status-new.json'])
    assert.equal(statSync(join(folder, name)).mode & 0o777, 0o600, name);
  const written = localStatusSchema.strict().parse(JSON.parse(read('status.json')));
  // The schema allows the two names of the new keys as well: here they would switch the first round.
  assert.deepEqual(Object.keys(written).sort(), [
    'ANON_KEY',
    'API_URL',
    'DB_URL',
    'JWT_SECRET',
    'SERVICE_ROLE_KEY',
  ]);
  const keys = envLines(read('keys.env'));
  assert.deepEqual(
    [written.JWT_SECRET, written.ANON_KEY, written.SERVICE_ROLE_KEY, written.API_URL],
    [keys.JWT_SECRET, keys.ANON_KEY, keys.SERVICE_ROLE_KEY, keys.API_URL],
  );
  const second = localStatusSchema.strict().parse(JSON.parse(read('status-new.json')));
  assert.deepEqual(
    [second.ANON_KEY, second.SERVICE_ROLE_KEY, second.DB_URL],
    [keys.SUPABASE_PUBLISHABLE_KEY, keys.SUPABASE_SECRET_KEY, written.DB_URL],
  );
});

test('the address inside is the one that compose.yml gives the gateway', () => {
  const folder = newFolder();
  run(folder);
  const text = readFileSync(join(folder, 'status-new.json'), 'utf8');
  const { SUPABASE_ROWS_URL } = localStatusSchema.parse(JSON.parse(text));
  const [, address = ''] = /ipv4_address: ([\d.]+)/.exec(setFile('compose.yml')) ?? [];
  const [, port = ''] =
    /address: 0\.0\.0\.0, port_value: (\d+)/.exec(setFile('gateway/lds.template.yaml')) ?? [];
  assert.equal(SUPABASE_ROWS_URL, `http://${address}:${port}`);
});

test('in a workflow every secret is masked before anything else is printed, `d` too', () => {
  const folder = newFolder();
  const { lines } = run(folder, { GITHUB_ACTIONS: 'true' });
  const masked = lines.filter((line) => line.startsWith('::add-mask::'));
  assert.deepEqual(lines.slice(0, masked.length), masked);
  assert.equal(lines.length, masked.length + 1);
  const keys = envLines(readFileSync(join(folder, 'keys.env'), 'utf8'));
  const [signing] = signingListSchema.parse(listOf(keys.JWT_KEYS ?? ''));
  const written = localStatusSchema
    .strict()
    .parse(JSON.parse(readFileSync(join(folder, 'status.json'), 'utf8')));
  const { API_URL, SET_ISSUER, JWT_KEYS, JWT_JWKS, ...secrets } = keys;
  assert.ok(API_URL && SET_ISSUER && JWT_KEYS && JWT_JWKS);
  const shared = Buffer.from(written.JWT_SECRET).toString('base64url');
  const wanted = [...Object.values(secrets), signing.d, shared, written.DB_URL];
  assert.deepEqual(
    wanted.filter((value) => !masked.includes(`::add-mask::${value}`)),
    [],
  );
});

test('outside a workflow no secret is printed at all', () => {
  const { lines } = run(newFolder());
  assert.deepEqual(lines, [
    'the keys of this set are made: keys.env, status.json and status-new.json',
  ]);
});
