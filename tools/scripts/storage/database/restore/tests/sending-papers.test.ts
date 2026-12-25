// sending-off.sql: a report that waited in the copy gets its PDF, and nobody is told again. The
// report itself says so (paper_quiet), so a retry by hand or by the old timer keeps quiet too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const ROOT = new URL('../../../../../../', import.meta.url);
const sqlOf = (name: string): string =>
  readFileSync(new URL(`../sql/${name}.sql`, import.meta.url), 'utf8')
    .replaceAll(/--.*$/gm, '')
    .replaceAll(/\s+/g, ' ');
/** Every report that has no PDF yet: also one that a person asks for later, after a failure. */
const WAITS = "status = 'submitted' and pdf_status is distinct from 'ready' and not paper_quiet";
const HAS_COLUMN =
  /if exists \(select from information_schema\.columns .*?'paper_quiet'\) then update/;

test('it makes every report without its PDF quiet, and only then asks for the papers', () => {
  const off = sqlOf('sending-off');
  const quiet = off.indexOf(`update public.lesson_reports set paper_quiet = true where ${WAITS};`);
  assert.ok(quiet > 0 && quiet < off.indexOf('perform public.ask_missing_report_papers();'));
});

test('the code that queues the messages reads the same word', () => {
  const path = 'apps/api/src/modules/reporting/report-pdf/report-pdf.publisher.ts';
  const publisher = readFileSync(new URL(path, ROOT), 'utf8');
  assert.match(publisher, /if \(source\.report\.paper_quiet\) return \{ path, messages: \[\] \};/);
});

test('a copy from before the column has nothing to make quiet, and stops neither file', () => {
  assert.match(sqlOf('sending-off'), HAS_COLUMN);
  assert.match(sqlOf('sending-check'), /column_name = 'paper_quiet'\) as papers/);
});

test('the check counts a report that would still tell its family as something that goes out', () => {
  const check = sqlOf('sending-check');
  assert.ok(check.includes(`count(*) as loud from public.lesson_reports where ${WAITS}`));
  assert.match(check, /select 'ready', .*\+ :loud\b/);
});
