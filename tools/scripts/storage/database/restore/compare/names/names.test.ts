// The log is public: a name is shown only when a migration file holds it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DumpEntry } from '../../dump-text/index.ts';
import { ofEntry, ofLink, ofTable, ofThing, placeOf, publicNames } from './index.ts';

const isPublic = publicNames([
  'create table public.lessons (id uuid primary key, teacher_id uuid);',
  'create policy lessons_read on lessons for select to authenticated using (true);',
  'create policy "read own rows" on public.lessons; -- see auth.users and wa_import',
  "create function public.f(p_id uuid, p_note text); insert into storage.buckets values ('chat-media');",
]);

const HIDDEN = 'an object that stands in no migration file';
const place = (type: string, name: string, schema = 'public'): string => {
  const entry: DumpEntry = { type, name, schema, owner: 'postgres', body: '' };
  return placeOf(ofEntry(entry), isPublic);
};

test('a table is shown when its schema and its name stand in the migrations', () => {
  assert.equal(placeOf(ofTable('table', 'public.lessons'), isPublic), 'table public.lessons');
  assert.equal(placeOf(ofTable('table', 'auth.users'), isPublic), 'table auth.users');
  assert.equal(
    placeOf(ofTable('table', 'public."chat-media"'), isPublic),
    'table public."chat-media"',
  );
  for (const name of ['public.lesson', 'public.essons', 'secret.lessons', 'public."le""ssons"'])
    assert.equal(placeOf(ofTable('table', name), isPublic), `table, ${HIDDEN}`, name);
});

test('of an object that Supabase itself made in auth the schema is told, not the name', () => {
  assert.equal(
    placeOf(ofTable('table', 'auth.passkeys'), isPublic),
    `table in the schema auth, ${HIDDEN}`,
  );
  assert.equal(place('POLICY', 'passkeys p', 'auth'), `POLICY in the schema auth, ${HIDDEN}`);
  assert.equal(place('POLICY', 'passkeys p'), `POLICY, ${HIDDEN}`);
});

test('a name counts only as a whole, never as a part of a longer one', () => {
  for (const [name, known] of [
    ['lessons', true],
    ['lessons_read', true],
    ['read own rows', true],
    ['chat-media', true],
    ['lessons_rea', false],
    ['essons', false],
    ['own rows today', false],
    ['', false],
  ] as const)
    assert.equal(isPublic(name), known, name);
});

test('rules and rights are shown with the name of their object', () => {
  const shown: [string, string][] = [
    ['FUNCTION', 'f(uuid, text)'],
    ['ACL', 'FUNCTION f(uuid, text)'],
    ['ACL', 'TABLE lessons'],
    ['ACL', 'COLUMN lessons.teacher_id'],
    ['ACL', 'SCHEMA public'],
    ['COMMENT', 'POLICY lessons_read ON lessons'],
    ['COMMENT', 'MATERIALIZED VIEW lessons'],
    ['POLICY', 'lessons read own rows'],
    ['ROW SECURITY', 'lessons'],
    ['DEFAULT ACL', 'DEFAULT PRIVILEGES FOR TABLES'],
  ];
  for (const [type, name] of shown) assert.equal(place(type, name), `${type} ${name} (public)`);
  assert.equal(place('SCHEMA', 'wa_import', '-'), 'SCHEMA wa_import');
});

test('of a rule with an unknown name the table is told, and nothing more', () => {
  assert.equal(place('POLICY', 'lessons my secret'), `POLICY on lessons, ${HIDDEN}`);
  assert.equal(place('TRIGGER', 'lessons secret'), `TRIGGER on lessons, ${HIDDEN}`);
  assert.equal(place('TRIGGER', 'secret lessons'), `TRIGGER, ${HIDDEN}`);
  const link = ofLink('public.lessons.lessons_teacher_id_fkey');
  assert.equal(placeOf(link, isPublic), `link on public.lessons, ${HIDDEN}`);
  assert.equal(placeOf(ofLink('public.secret.k'), isPublic), `link, ${HIDDEN}`);
});

test('an unknown function, argument, column or thing stays hidden', () => {
  const hidden: [string, string][] = [
    ['FUNCTION', 'secret(uuid)'],
    ['FUNCTION', 'f(public.secret)'],
    ['FUNCTION', 'f(uuid(1), secret)'],
    ['ACL', 'FUNCTION f(text)(secret)'],
    ['ACL', 'FUNCTION secret(uuid)'],
    ['ACL', 'COLUMN lessons.secret'],
    ['ACL', 'TABLE "lessons"'],
    // Words in capitals are the kind only where pg_dump writes one, once and first.
    ['ACL', 'TABLE SARA AHMED lessons'],
    ['ACL', 'SARA lessons'],
    ['COMMENT', 'TABLE TABLE lessons'],
    ['COMMENT', 'POLICY SARA lessons_read ON lessons'],
    ['TABLE', 'secret'],
  ];
  for (const [type, name] of hidden) assert.equal(place(type, name), `${type}, ${HIDDEN}`, name);
  assert.equal(place('TABLE', 'lessons', 'secret'), `TABLE, ${HIDDEN}`);
  assert.equal(placeOf(ofThing('bucket', 'chat-media'), isPublic), 'bucket chat-media');
  assert.equal(placeOf(ofThing('bucket', 'secret'), isPublic), `bucket, ${HIDDEN}`);
});
