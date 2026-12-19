import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findings } from '../check.mjs';

const kinds = (sql) => findings(sql).map((f) => f.kind);

test('a do block runs at migrate time: its statement is refused at its own line', () => {
  const sql = [
    'select 1;',
    'do $$',
    'begin',
    "  if exists (select 1 from pg_attribute where attname = 'y') then",
    '    alter table x drop column y;',
    '  end if;',
    'end $$;',
  ].join('\n');
  assert.deepEqual(findings(sql), [
    { line: 5, kind: 'drop column', text: 'alter table x drop column y' },
  ]);
});

const REFUSED = [
  ['do $do$ begin truncate lessons; end $do$;', 'truncate'],
  ['DO LANGUAGE plpgsql $$ BEGIN ALTER TABLE x RENAME COLUMN a TO b; END $$;', 'rename'],
  ['do $$ begin if true then null; else drop view v; end if; end $$;', 'drop view'],
  ['do $$ begin for r in select 1 loop alter table x alter column y type text; end loop; end $$;', 'retype'],
  ['do $$ declare n int; begin drop function f(int); end $$;', 'drop function'],
];

test('each statement a do block runs is checked like the file’s own', () => {
  for (const [sql, kind] of REFUSED) assert.deepEqual(kinds(sql), [kind], sql);
});

test('a do block that only expands passes', () => {
  const sql = [
    'do $$ begin',
    "  if not exists (select 1 from information_schema.columns where column_name = 'y') then",
    '    alter table x add column y int;',
    '    create index if not exists x_y on x (y);',
    '  end if;',
    '  alter table x add constraint x_y_check check (y is not null) not valid;',
    'exception when duplicate_column then null;',
    'end $$;',
    "do $$ begin create type public.k as enum ('a'); exception when duplicate_object then null; end $$;",
  ].join('\n');
  assert.deepEqual(findings(sql), []);
});

test('execute strings in a do block and function or procedure bodies are not read', () => {
  const sql = [
    "do $$ begin execute 'drop table lessons'; execute format('alter table %I drop x', 't'); end $$;",
    'create function f() returns void language plpgsql as $$ begin drop table lessons; end $$;',
    'create procedure p() language plpgsql as $p$ begin alter table x drop column y; end $p$;',
    'insert into t (id) values (1) on conflict (id) do update set id = excluded.id;',
  ].join('\n');
  assert.deepEqual(findings(sql), []);
});
