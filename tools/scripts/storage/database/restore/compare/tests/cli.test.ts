import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  compareFolder,
  LINKS,
  migrationsFolder,
  OBJECTS,
  OUTSIDE,
  ROWS,
} from '../../testing/compare/index.ts';
import { folderOf, start, type Started } from '../../testing/program/index.ts';
import { aFunction, schemaText } from '../../testing/schema-text/index.ts';

const MIGRATIONS_DIR = migrationsFolder();
const compared = (folder: string, env: Record<string, string> = {}): Started =>
  start('compare/cli.ts', { args: [folder], env: { MIGRATIONS_DIR, ...env } });

const TOTALS = [
  'compared: 2 tables, 340 rows, 1 counters',
  'links: 1, rights: 1, rules and other objects: 3, things outside the copy: 2',
  'in the schema auth only counted: nothing',
  'allowed differences: 0',
];

test('a restore that lost nothing: the totals, and green', () => {
  const report = join(folderOf({}), 'report.txt');
  const { status, lines, log } = compared(compareFolder(), { REPORT: report });
  assert.deepEqual(lines, [...TOTALS, 'the restored database is the copy: 0 differences']);
  assert.deepEqual([status, log], [0, `${lines.join('\n')}\n`]);
  assert.match(readFileSync(report, 'utf8'), /^rows=0\ncounters=0\nlinks=0\nrights=0\n/);
});

test('each file is really compared: one fault in each turns it red in its own kind', () => {
  const { 'auth.users': users, ...lost } = ROWS;
  const faults: [string, string, string][] = [
    ['target-rows.json', JSON.stringify(lost), 'rows: table auth.users: missing'],
    [
      'copy-rows.json',
      JSON.stringify(lost),
      'rows: table auth.users: only in the restored database',
    ],
    ['target-schema.sql', schemaText(...OBJECTS.slice(0, 3)), 'rights: ACL FUNCTION f(uuid)'],
    ['copy-schema.sql', schemaText(...OBJECTS.toSpliced(2, 1)), 'policies: POLICY lessons lessons'],
    ['links.txt', LINKS.replace('s|0', 's|7'), 'links: link on public.lessons, an object that'],
    ['links.txt', LINKS.replace('s|0', 'f|0'), 'links: link on public.lessons, an object that'],
    ['outside.txt', OUTSIDE.replace('a|t', 'a|f'), 'outside: bucket chat-media: missing'],
  ];
  assert.equal(users.rows, 40);
  for (const [file, text, line] of faults) {
    const report = join(folderOf({}), 'report.txt');
    const { status, lines } = compared(compareFolder({ [file]: text }), { REPORT: report });
    assert.equal(status, 1, line);
    const kind = line.split(':')[0] ?? '';
    const [verdict = '', difference = '', ...more] = lines.slice(TOTALS.length);
    assert.equal(
      verdict,
      `::error::the restored database is not the copy: 1 differences (${kind} 1)`,
    );
    assert.ok(difference.startsWith(`- ${line}`), difference);
    assert.deepEqual(more, []);
    const report1 = readFileSync(report, 'utf8')
      .split('\n')
      .filter((one) => /[1-9]$/.test(one));
    assert.deepEqual(report1, [`${kind}=1`]);
  }
});

test('what weighs most is told first: rows, then links, then what stands outside', () => {
  const { lines } = compared(
    compareFolder({
      'outside.txt': OUTSIDE.replace('a|t', 'a|f'),
      'links.txt': LINKS.replace('s|0', 's|7'),
      'target-rows.json': JSON.stringify({ ...ROWS, 'auth.users': ROWS['public.lessons'] }),
    }),
  );
  assert.match(lines[TOTALS.length] ?? '', /: 3 differences \(rows 1, links 1, outside 1\)$/);
  assert.deepEqual(
    lines.slice(TOTALS.length + 1).map((line) => line.split(':')[0]),
    ['- rows', '- links', '- outside'],
  );
});

test('two schema texts that differ in broken signs only are not taken for the same', () => {
  const folder = compareFolder();
  for (const [name, byte] of [
    ['copy', 0xff],
    ['target', 0xfe],
  ] as const) {
    const text = schemaText(...OBJECTS, aFunction('g()', '@')).split('@');
    const [head = '', tail = ''] = text;
    const bytes = Buffer.concat([Buffer.from(head), Buffer.from([byte]), Buffer.from(tail)]);
    writeFileSync(join(folder, `${name}-schema.sql`), bytes);
  }
  assert.equal(compared(folder).status, 1);
});

test('a file that is empty or missing is red, and never green', () => {
  const files = [
    'copy-rows.json',
    'target-rows.json',
    'copy-schema.sql',
    'target-schema.sql',
    'links.txt',
    'outside.txt',
  ];
  for (const file of files) {
    const { status, log } = compared(compareFolder({ [file]: '' }));
    assert.deepEqual([status, log], [1, `::error::${file} is empty\n`]);
  }
  assert.equal(compared(folderOf({})).status, 1);
});

test('nothing on both sides is red too', () => {
  const empty = { 'copy-schema.sql': schemaText(), 'target-schema.sql': schemaText() };
  const rows = { 'copy-rows.json': '{}', 'target-rows.json': '{}' };
  const cases: [Record<string, string>, string][] = [
    [empty, 'rights, rules'],
    [rows, 'tables, rows'],
    [{ 'links.txt': 'keys|0\n' }, 'links'],
    [{ 'outside.txt': '\n' }, 'outside'],
  ];
  for (const [over, what] of cases) {
    const { status, log } = compared(compareFolder(over));
    assert.deepEqual([status, log], [1, `::error::nothing was compared of: ${what}\n`]);
  }
});

test('fewer answers than links is red', () => {
  const { status, log } = compared(compareFolder({ 'links.txt': LINKS.replace('1', '269') }));
  assert.deepEqual([status, log], [1, '::error::1 of 269 links were looked at\n']);
});

test('a broken file of rows is red, and none of its words come into the log', () => {
  const report = join(folderOf({}), 'report.txt');
  const texts = ['{"public.secret": 41234', '{"public.secret": {"rows": 41234}}'];
  for (const text of texts) {
    const { status, log } = compared(compareFolder({ 'copy-rows.json': text }), { REPORT: report });
    assert.equal(status, 1);
    assert.doesNotMatch(log, /secret|41234/);
    assert.equal(existsSync(report), false);
  }
});

test('without the folder of migrations nobody knows which names may be shown', () => {
  const { status, log } = start('compare/cli.ts', { args: [compareFolder()] });
  assert.equal(status, 1);
  assert.equal(log, '::error::MIGRATIONS_DIR must name the folder of the migrations\n');
});
