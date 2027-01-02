import assert from 'node:assert/strict';
import { test } from 'node:test';
import { policiesBut, runCheck } from '../testing/run-check.ts';

const NO_VALUE = (keys: Readonly<Record<string, string>>, log: string): readonly string[] =>
  Object.entries(keys)
    .filter(([name, value]) => name.startsWith('SET_PASSWORD') && log.includes(value))
    .map(([name]) => name);

test('live: green when the rules of live messages stand, both tables are told and every migration ran', () => {
  const { status, log } = runCheck('live');
  assert.equal(status, 0, log);
  assert.match(log, /live messages can be sent, 3 migrations/);
});

for (const [name, sql, sentence] of [
  ['the inbox has no rule', { pg_policies: policiesBut('inbox_staff_read') }, /inbox_staff_read/],
  ['nobody may watch', { pg_policies: policiesBut('presence_watch') }, /presence_watch/],
  ['nobody may show up', { pg_policies: policiesBut('presence_track') }, /presence_track/],
  ['the staff pages hear nothing', { pg_policies: policiesBut('hr_staff_read') }, /hr_staff_read/],
  ['a table is not told', { pg_publication_tables: 'channel_messages' }, /wa_calls/],
  ['a migration is missing', { schema_migrations: '1\n2' }, /migrations/],
  ['one more ran than stands in the folder', { schema_migrations: '1\n2\n3\n4' }, /migrations/],
] as const)
  test(`live: red when ${name}`, () => {
    const { status, log } = runCheck('live', { sql });
    assert.equal(status, 1);
    assert.match(log, sentence);
  });

test('live: it only looks, for a check that installs would hide what is missing', () => {
  const { calls } = runCheck('live');
  assert.deepEqual(
    calls.filter((call) => /_install|create|drop|insert/i.test(call)),
    [],
  );
});

test('live: the rows part is told to read the tables again when it does not know them yet', () => {
  const { status, calls } = runCheck('live', { rowsKnownAfter: 'reload schema' });
  assert.equal(status, 0);
  assert.ok(calls.some((call) => call.includes("notify pgrst, 'reload schema'")));
  assert.equal(runCheck('live', { rowsKnownAfter: 'never' }).status, 1);
});

test('doors: green when each does its task and is refused, for the right reason, one other', () => {
  const { status, log, keys } = runCheck('doors');
  assert.equal(status, 0, log);
  for (const user of ['postgres', 'set_dump', 'set_counts', 'set_copy'])
    assert.match(log, new RegExp(`^${user}: `, 'm'));
  assert.deepEqual(NO_VALUE(keys, log), []);
});

for (const open of [
  'postgres makes a superuser',
  'set_dump writes',
  'set_counts writes',
  'set_counts reads the logins',
  'set_copy reads a table',
  'authenticator',
  'supabase_auth_admin',
  'supabase_storage_admin',
  'supabase_admin',
  'the usual password',
])
  test(`doors: red when this one is open: ${open}`, () => {
    const { status, log, keys } = runCheck('doors', { open });
    assert.equal(status, 1, log);
    assert.deepEqual(NO_VALUE(keys, log), []);
  });

test('doors: red when the refusal has another reason than the rule, such as a dead server', () => {
  const { status, log } = runCheck('doors', { refusal: 'could not connect: Connection refused' });
  assert.equal(status, 1);
  assert.match(log, /another reason/);
});

test('doors: red when a user cannot do its own task', () => {
  for (const shut of ['postgres', 'set_dump', 'set_counts', 'set_copy']) {
    const { status, log } = runCheck('doors', { shut });
    assert.equal(status, 1);
    assert.ok(log.includes(`${shut} cannot`), log);
  }
});

test('kept: red when the login of the journeys is gone', () => {
  assert.equal(runCheck('kept').status, 0);
  assert.equal(runCheck('kept', { sql: { 'auth.users': '0' } }).status, 1);
});

test('another word is refused', () => {
  assert.equal(runCheck('all').status, 1);
});
