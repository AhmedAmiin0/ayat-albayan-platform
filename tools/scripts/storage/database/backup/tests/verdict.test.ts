// Step «Say what needs a person», the last job: everything is said, then the run is red or green.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runScript } from '../testing/run-script.ts';
import type { ScriptRun } from '../testing/run-script.types.ts';
import { assertNothingLeaked, DB_URL } from '../testing/secrets.ts';

const CALM = {
  ACTION: 'dump',
  MB: '173',
  OTHER_MB: '0',
  WEEK_MB: '170',
  WEEK_HOURS: '168',
  LATE: 'false',
  KEPT: 'true',
};

const verdict = (over: Record<string, string> = {}): ScriptRun =>
  runScript('verdict.sh', { env: { ...CALM, ...over } });

const reds = (run: ScriptRun): string[] => run.log.match(/^::error::.*$/gm) ?? [];

function assertRed(run: ScriptRun, sentence: RegExp): void {
  assert.equal(run.status, 1, run.log);
  assert.equal(reds(run).length, 1, run.log);
  assert.match(reds(run)[0] ?? '', sentence);
  assert.match(reds(run)[0] ?? '', /docs\/backups\.md/);
}

function assertGreen(run: ScriptRun): void {
  assert.equal(run.status, 0, run.log);
  assert.deepEqual(reds(run), []);
}

test('a calm night is green and says the size, the limit and the growth', () => {
  const run = verdict();
  assertGreen(run);
  assert.match(run.log, /173 MB.*300 MB/);
  assert.match(run.log, /3 MB in 168 hours/);
  assert.doesNotMatch(run.log, /::/);
});

test('no store has the new copy: red', () => {
  for (const KEPT of ['false', '', 'maybe'])
    assertRed(verdict({ KEPT }), /no store has the new copy/);
});

test('more than 30 hours without a copy: red, though this night has one', () => {
  assertRed(verdict({ LATE: 'true' }), /more than 30 hours passed without a copy/);
});

test('the size of the whole account: 300 MB is still green, 301 is red', () => {
  const week = { WEEK_MB: '', WEEK_HOURS: '' };
  for (const [MB, OTHER_MB] of [
    ['299', '0'],
    ['300', '0'],
    ['173', '127'],
  ] as const)
    assertGreen(verdict({ MB, OTHER_MB, ...week }));
  for (const [MB, OTHER_MB] of [
    ['301', '0'],
    ['173', '130'],
    ['173', ' 130 \t'],
    ['173', '0128'],
  ] as const)
    assertRed(verdict({ MB, OTHER_MB, ...week }), /30[13] MB.*300 MB.*free space.*Hostinger VPS/);
});

test('growth: exactly 3 MB a day is green, more is red, whatever the hours', () => {
  const rows = [
    { MB: '191', WEEK_HOURS: '168', red: false },
    { MB: '192', WEEK_HOURS: '168', red: true },
    { MB: '192', WEEK_HOURS: '176', red: false },
    { MB: '188', WEEK_HOURS: '144', red: false },
    { MB: '189', WEEK_HOURS: '144', red: true },
    { MB: '100', WEEK_HOURS: '168', red: false },
  ];
  for (const { red, ...sizes } of rows) {
    const run = verdict(sizes);
    if (red) assertRed(run, /grew by \d+ MB in \d+ hours.*3 MB a day/);
    else assertGreen(run);
  }
});

test('an unknown week is one plain line, not red', () => {
  const rows = [
    ['', '168'],
    ['170', ''],
    ['170', '0'],
  ] as const;
  for (const [WEEK_MB, WEEK_HOURS] of rows) {
    const run = verdict({ WEEK_MB, WEEK_HOURS });
    assertGreen(run);
    assert.match(run.log, /^growth: unknown/m);
    assert.doesNotMatch(run.log, /::/);
  }
});

test('an unknown size is a warning, not red', () => {
  for (const MB of ['', 'unknown']) {
    const run = verdict({ MB });
    assertGreen(run);
    assert.match(run.log, /^::warning::.*size.*docs\/backups\.md/m);
  }
});

test('the size of the other databases not typed in: a red line, but the job stays green', () => {
  for (const OTHER_MB of ['', '130 MB', '-1', '1.5', DB_URL]) {
    const run = verdict({ OTHER_MB });
    assert.equal(run.status, 0, run.log);
    assert.equal(reds(run).length, 1);
    assert.match(reds(run)[0] ?? '', /Usage.*DB_OTHER_PROJECTS_MB.*docs\/backups\.md/);
    assertNothingLeaked(run.log);
  }
  assert.equal(verdict({ OTHER_MB: '', MB: '301', WEEK_MB: '' }).status, 1);
});

test('everything wrong at once: every sentence is said before the job ends red', () => {
  const run = verdict({ MB: '400', OTHER_MB: '', LATE: 'true', KEPT: 'false' });
  assert.equal(run.status, 1);
  assert.equal(reds(run).length, 5, run.log);
});

test('no copy for 30 hours and no try left: this start is red, with that one sentence', () => {
  for (const ACTION of ['none', 'refill']) {
    const run = verdict({ ACTION, LATE: 'true', KEPT: 'false', MB: '', OTHER_MB: '' });
    assertRed(run, /more than 30 hours.*last tries.*failed.*start the workflow by hand/);
    assert.equal(run.log.split('\n').length, 2, run.log);
    assertGreen(verdict({ ACTION, LATE: 'false', KEPT: 'false' }));
  }
});

test('nothing handed on by the jobs before: red, not a silent pass', () => {
  const run = runScript('verdict.sh');
  assert.equal(run.status, 1);
  assert.match(run.log, /no store has the new copy/);
});
