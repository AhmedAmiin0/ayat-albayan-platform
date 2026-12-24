// sending-off.sql: a report that waited in the copy gets its PDF, and nobody is told again. Its
// work item says so with `quiet`, a word that the api's payload schema and the database both know.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('../../../../../../', import.meta.url);
const PAPER = 'apps/api/src/modules/reporting/report-pdf/paper/';
const textOf = (path: string): string => readFileSync(new URL(path, ROOT), 'utf8');
const sqlOf = (name: string): string =>
  readFileSync(new URL(`../sql/${name}.sql`, import.meta.url), 'utf8')
    .replaceAll(/--.*$/gm, '')
    .replaceAll(/\s+/g, ' ');

test('it makes every waiting report quiet, under the kind and the word of the code', () => {
  const [, kind = ''] = /kind: '([\w.]+)'/.exec(textOf(`${PAPER}report-paper.work.ts`)) ?? [];
  assert.match(textOf(`${PAPER}report-paper.schemas.ts`), /\bquiet: z\.boolean\(\)/);
  const off = sqlOf('sending-off');
  assert.ok(off.includes(`payload || '{"quiet": true}' where state = 'open' and kind = '${kind}'`));
});

test('a waiting report without an item gets a quiet one, before the items are made quiet', () => {
  const off = sqlOf('sending-off');
  const asks = off.indexOf('perform public.ask_missing_report_papers(clock_timestamp());');
  assert.ok(asks > 0 && asks < off.indexOf('update public.work_items'));
});

test('a copy from before the table has nothing to make quiet, and stops neither file', () => {
  assert.match(
    sqlOf('sending-off'),
    /if to_regclass\('public\.work_items'\) is not null then perform/,
  );
  assert.match(sqlOf('sending-check'), /to_regclass\('public\.work_items'\) is not null as papers/);
});

test('the check counts a report that would still tell its family as something that goes out', () => {
  const check = sqlOf('sending-check');
  assert.match(
    check,
    /count\(\*\) as loud from public\.work_items .*not \(payload @> '\{"quiet": true\}'\)/,
  );
  assert.match(check, /select 'ready', .*\+ :loud;/);
});
