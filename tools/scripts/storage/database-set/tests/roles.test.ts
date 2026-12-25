import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { compose, ROOT, setFile } from '../testing/set.ts';

const PEOPLE = ['postgres', 'set_dump', 'set_counts', 'set_copy'];
const MADE = PEOPLE.slice(1);
const PARTS = ['authenticator', 'supabase_auth_admin', 'supabase_storage_admin', 'supabase_admin'];
const MIGRATIONS = join(ROOT, 'packages/db/supabase/migrations');
const [{ subnet, gateway }] = compose.networks.default.ipam.config;

const linesOf = (file: string, remark: string): readonly string[] =>
  setFile(file)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith(remark));
const rules = linesOf('postgres/pg_hba.conf', '#').map((line) => line.split(/\s+/).join(' '));
const statements = linesOf('postgres/roles.sql', '--').join(' ').split(';');
const rolesSql = statements.map((line) => line.trim());

test('one line for each person at the door, then a refusal of everything else there', () => {
  assert.deepEqual(
    rules.filter((rule) => rule.includes(`${gateway}/32`)),
    [
      ...PEOPLE.slice(0, 3).map((user) => `host all ${user} ${gateway}/32 scram-sha-256`),
      `host replication set_copy ${gateway}/32 scram-sha-256`,
      `host all all ${gateway}/32 reject`,
      `host replication all ${gateway}/32 reject`,
    ],
  );
});

test('the four parts come from the network of compose.yml, after the lines of the door', () => {
  const wanted = PARTS.map((user) => `host all ${user} ${subnet} scram-sha-256`);
  assert.deepEqual(
    rules.filter((rule) => rule.includes(subnet)),
    wanted,
  );
  const last = rules.indexOf(`host replication all ${gateway}/32 reject`);
  assert.ok(wanted.every((rule) => rules.indexOf(rule) > last));
});

test('whatever no line names is refused: the last two lines say so', () => {
  assert.deepEqual(rules.slice(-2), ['host replication all all reject', 'host all all all reject']);
});

test('nobody is trusted but the first user of the image, inside its own container', () => {
  assert.deepEqual(
    rules.filter((rule) => !/ (scram-sha-256|reject)$/.test(rule)),
    ['local all supabase_admin trust', 'local all all peer map=supabase_map'],
  );
});

test('none of the three new users is superuser or may make roles or databases', () => {
  const own = rolesSql.filter((line) => MADE.some((role) => line.includes(role)));
  assert.ok(own.length >= MADE.length);
  assert.deepEqual(
    own.filter((line) =>
      /\b(superuser|createrole|createdb|admin option|all privileges)\b/i.test(line),
    ),
    [],
  );
});

test('the two readers only read, and the one who copies gets no table', () => {
  const grants = rolesSql.filter((line) => /^grant\b/i.test(line));
  assert.deepEqual(grants, [
    'grant pg_read_all_data to set_dump',
    'grant usage on schema public to set_counts',
  ]);
  // A leaked password of the counts must not give password hashes or renewal keys.
  assert.ok(
    rolesSql.includes(
      'alter default privileges for role postgres in schema public grant select on tables to set_counts',
    ),
  );
  for (const role of ['set_dump', 'set_counts'])
    assert.ok(rolesSql.includes(`alter role ${role} set default_transaction_read_only = on`), role);
  const [copy = ''] = rolesSql.filter((line) => line.startsWith('create role set_copy'));
  assert.match(copy, /\breplication\b/);
  assert.doesNotMatch(copy, /bypassrls/);
});

test('every user has a password of its own, read from the environment', () => {
  const asked = [...setFile('postgres/roles.sql').matchAll(/^\\set (\w+) `echo "\$(\w+)"`$/gm)];
  const named = asked.map(([, , name = '']) => name);
  const given = Object.keys(compose.services.db?.environment ?? {});
  assert.deepEqual(named.sort(), given.filter((name) => name !== 'POSTGRES_PASSWORD').sort());
  for (const [, variable = ''] of asked)
    assert.equal(setFile('postgres/roles.sql').split(`:'${variable}'`).length, 2, variable);
  for (const user of [...PEOPLE, ...PARTS.slice(0, 3)])
    assert.equal(
      rolesSql.filter((line) => line.includes(`role ${user} `) && line.includes('password')).length,
      1,
      user,
    );
  assert.doesNotMatch(setFile('postgres/roles.sql'), /password\s+'/i);
});

test('these users stand in no migration: they belong to the set, not to the platform', () => {
  const named = readdirSync(MIGRATIONS).filter((file) =>
    MADE.some((role) => readFileSync(join(MIGRATIONS, file), 'utf8').includes(role)),
  );
  assert.deepEqual(named, []);
});

test('the log never gets a statement, and what live updates need is left alone', () => {
  const limits = linesOf('postgres/limits.conf', '#');
  for (const line of [
    'ssl = off',
    'log_statement = none',
    'log_min_error_statement = panic',
    'log_min_duration_statement = -1',
    'auto_explain.log_min_duration = -1',
    'log_error_verbosity = terse',
  ])
    assert.ok(limits.includes(line), line);
  assert.ok(limits.some((line) => line.startsWith('shared_buffers = ')));
  assert.ok(limits.some((line) => line.startsWith('max_slot_wal_keep_size = ')));
  assert.doesNotMatch(limits.join('\n'), /wal_level|shared_preload_libraries/);
});
