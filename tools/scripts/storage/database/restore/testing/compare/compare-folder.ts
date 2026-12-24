// The folder that compare.sh fills for compare/cli.ts, for one small restored database.
import {
  aFunction,
  aPolicy,
  aTable,
  rightsOn,
  schemaText,
  type ObjectText,
} from '../schema-text/index.ts';
import { folderOf } from '../program/index.ts';

export const OBJECTS: readonly ObjectText[] = [
  aTable('lessons'),
  aFunction('f(uuid)'),
  aPolicy('lessons', 'lessons_read'),
  rightsOn('FUNCTION f(uuid)', 'anon', 'service_role'),
];

export const ROWS = {
  'auth.users': { rows: 40, print: 'b', columns: 'id' },
  'public.lessons': { rows: 300, print: 'a', columns: 'id' },
  'sequence public.counter': { rows: 0, print: '5000 true', columns: '' },
};

export const LINKS = 'keys|1\npublic.lessons.lessons_teacher_id_fkey|s|0\n';
export const OUTSIDE = 'publication|lessons|t\nbucket|chat-media|t\n';

const WHOLE = {
  'copy-rows.json': JSON.stringify(ROWS),
  'target-rows.json': JSON.stringify(ROWS),
  'copy-schema.sql': schemaText(...OBJECTS),
  'target-schema.sql': schemaText(...OBJECTS),
  'links.txt': LINKS,
  'outside.txt': OUTSIDE,
  'roles.txt': 'anon\nauthenticated\npostgres\nservice_role\n',
};

/** The folder of a restore that lost nothing; `over` replaces some of its files. */
export const compareFolder = (over: Partial<typeof WHOLE> = {}): string =>
  folderOf({ ...WHOLE, ...over });

/** A folder of migrations that names every object of `OBJECTS`. */
export const migrationsFolder = (): string =>
  folderOf({
    '20261201000100_one.sql':
      'create table lessons (id uuid references auth.users); create function public.f(p uuid) …',
    '20261202000100_two.sql': "create policy lessons_read on lessons …; values ('chat-media');",
  });
