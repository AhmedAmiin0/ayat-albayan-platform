import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compose } from '../testing/set.ts';

const { services } = compose;
const parts = Object.values(services);
const LIMITS = { db: 2048, auth: 256, rest: 256, realtime: 640, storage: 256, gateway: 128 };
const megabytes = (limit: string): number => Number(/^(\d+)m$/.exec(limit)?.[1]);

test('the set is a project of its own with exactly six parts', () => {
  assert.equal(compose.name, 'ayat-database');
  assert.deepEqual(Object.keys(services).sort(), Object.keys(LIMITS).sort());
});

test('every part has its memory limit, together 3,584 MB', () => {
  const limits = Object.fromEntries(
    Object.entries(services).map(([name, { mem_limit }]) => [name, megabytes(mem_limit)]),
  );
  assert.deepEqual(limits, LIMITS);
  assert.equal(
    Object.values(limits).reduce((sum, limit) => sum + limit, 0),
    3584,
  );
});

test('only the database and the gateway have a port, on this machine unless told otherwise', () => {
  const open = Object.entries(services).filter(([, { ports }]) => ports.length > 0);
  assert.deepEqual(open.map(([name]) => name).sort(), ['db', 'gateway']);
  assert.deepEqual(open.flatMap(([, { ports }]) => ports).sort(), [
    '${SET_DOOR_ADDRESS:-127.0.0.1}:${SET_API_PORT:-54321}:8000',
    '${SET_DOOR_ADDRESS:-127.0.0.1}:${SET_DATABASE_PORT:-54322}:5432',
  ]);
});

test('a part waits until the one it needs is healthy, not only started', () => {
  const waits = JSON.stringify(parts).match(/"condition":"\w+"/g) ?? [];
  assert.deepEqual([...new Set(waits)], ['"condition":"service_healthy"']);
});

test('no part leaves its network or gets rights over the machine', () => {
  const FORBIDDEN = ['network_mode', 'privileged', 'cap_add', 'pid', 'devices', 'expose'];
  assert.deepEqual(
    parts.flatMap((part) => FORBIDDEN.filter((key) => key in part)),
    [],
  );
  assert.ok(!JSON.stringify(parts).includes('docker.sock'));
});

test('the gateway, the only part that strangers reach, runs without any right', () => {
  assert.partialDeepStrictEqual(services.gateway, {
    user: '101:101',
    cap_drop: ['ALL'],
    security_opt: ['no-new-privileges:true'],
  });
});

test('every part keeps small logs and tells whether it is healthy', () => {
  for (const { logging, healthcheck } of parts) {
    assert.deepEqual(logging, {
      driver: 'json-file',
      options: { 'max-size': '10m', 'max-file': '3' },
    });
    assert.match(healthcheck.interval, /^5s$/);
  }
});

test('no named volume: what must stay lies in the folder SET_DATA, the rest is read only', () => {
  const mounts = parts.flatMap(({ volumes }) => volumes);
  const kept = mounts.filter((mount) => mount.startsWith('${SET_DATA:?}/'));
  assert.deepEqual(kept, [
    '${SET_DATA:?}/postgres:/var/lib/postgresql/data',
    '${SET_DATA:?}/postgres-config:/etc/postgresql-custom',
    '${SET_DATA:?}/files:/var/lib/storage',
  ]);
  const own = mounts.filter((mount) => !kept.includes(mount));
  assert.deepEqual(
    own.filter((mount) => !/^\.\/[\w./-]+:\/[\w./-]+:ro$/.test(mount)),
    [],
  );
});

test('the live part keeps the name it reads its tenant from', () => {
  assert.equal(services.realtime?.container_name, 'realtime-dev.supabase-realtime');
});

test('every value that is made in the run is required, none has a value to fall back to', () => {
  const values = parts.flatMap(({ environment }) => Object.values(environment));
  const asked = values.flatMap((value) => value.match(/\$\{[^}]+\}/g) ?? []);
  assert.ok(asked.length > 15);
  assert.deepEqual(
    [...new Set(asked.filter((name) => !name.endsWith(':?}')))],
    ['${SET_FILES_DOOR:-shut}'],
  );
});

test('no password or key stands in the file itself', () => {
  const secret = /PASSWORD|SECRET|KEY|JWKS|COOKIE|DATABASE_URL|DB_URI/;
  const typed = parts
    .flatMap(({ environment }) => Object.entries(environment))
    .filter(([name, value]) => secret.test(name) && !/\$\{[A-Z_]+:\?\}/.test(value));
  assert.deepEqual(typed, []);
});
