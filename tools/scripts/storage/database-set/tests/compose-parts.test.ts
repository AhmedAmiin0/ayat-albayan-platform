// What each part is asked, whom it waits for and as whom it enters the database: every value once
// more, because each of them changed alone would start and be wrong.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compose, setFile } from '../testing/set.ts';

const { services } = compose;
const ofEach = <T>(read: (part: (typeof services)[string]) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(services).map(([name, part]) => [name, read(part)]));

test('each part is asked for its health in its own way', () => {
  assert.deepEqual(
    ofEach(({ healthcheck }) => healthcheck.test.join(' ')),
    {
      db: 'CMD pg_isready -U postgres -h localhost',
      auth: 'CMD wget -q --spider http://localhost:9999/health',
      rest: 'CMD postgrest --ready',
      realtime:
        'CMD-SHELL curl -sSfL --head -o /dev/null -H "Authorization: Bearer $$ANON_KEY" http://localhost:4000/api/tenants/realtime-dev/health',
      storage: 'CMD wget -q --spider http://storage:5000/status',
      gateway: "CMD-SHELL timeout 1 bash -c '</dev/tcp/127.0.0.1/8000'",
    },
  );
});

test('the four parts with rows wait until the database is healthy, not only started', () => {
  const waits = { db: { condition: 'service_healthy' } };
  assert.deepEqual(
    ofEach(({ depends_on }) => depends_on),
    { db: {}, auth: waits, rest: waits, realtime: waits, storage: waits, gateway: {} },
  );
});

test('each part enters the database as its own user', () => {
  const users = ofEach(
    ({ environment }) =>
      environment.DB_USER ??
      Object.values(environment)
        .map((value) => /^postgres:\/\/(\w+):/.exec(value)?.[1])
        .find(Boolean),
  );
  assert.deepEqual(users, {
    db: undefined,
    auth: 'supabase_auth_admin',
    rest: 'authenticator',
    realtime: 'supabase_admin',
    storage: 'supabase_storage_admin',
    gateway: undefined,
  });
});

test('Postgres keeps at most a quarter of its limit for itself, so its queries have room', () => {
  const limit = Number.parseInt(services.db?.mem_limit ?? '', 10);
  const own = Number(/^shared_buffers = (\d+)MB$/m.exec(setFile('postgres/limits.conf'))?.[1]);
  assert.ok(own >= limit / 16 && own <= limit / 4, `${own} of ${limit}`);
});
