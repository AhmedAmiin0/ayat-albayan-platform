// When is a new dump made, and when has nobody had one for too long? One dump costs a large part
// of the month's traffic, so every row here that says «no dump» protects the live database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BackupFacts, Self } from '../plan/index.ts';
import { verdict } from '../plan/index.ts';
import { ago, aRun, facts, SELF } from '../testing/plan.builder.ts';

const good = (id: number, hours: number) =>
  aRun(id).at(ago(hours)).dumped().kept('github', 'minio', 'second');

const SECOND = 1 / 3600;
/** Six planned starts a day for two weeks. */
const STARTS = Array.from({ length: 6 * 14 }, (_, i) => SELF.now + i * 4 * 3_600_000);

test('the age of the newest good copy decides: a dump from 20 hours on, late after 30', () => {
  const rows: [number, string, boolean][] = [
    [0.1, 'none', false],
    [19.9, 'none', false],
    [20 - SECOND, 'none', false],
    [20, 'dump', false],
    [24, 'dump', false],
    [30, 'dump', false],
    [30 + SECOND, 'dump', true],
    [200, 'dump', true],
  ];
  for (const [hours, action, late] of rows) {
    const plan = verdict(facts(good(1, hours)), SELF);
    assert.deepEqual([plan.action, plan.late], [action, late], `${String(hours)} hours old`);
  }
});

test('no good copy in the days that were read: a dump, and late', () => {
  const rows: [string, BackupFacts][] = [
    ['no run at all', facts()],
    ['cancelled while it waited', facts(aRun(1).at(ago(3)).neverStarted())],
    ['the dump job was skipped', facts(aRun(1).at(ago(3)))],
    ['the dump failed', facts(aRun(1).at(ago(3)).dumped('failure').failed('github', 'skipped'))],
    ['cancelled inside the dump', facts(aRun(1).at(ago(3)).dumped('cancelled'))],
    ['still dumping', facts(aRun(1).at(ago(0.1)).dumped(null).going())],
    [
      'dumped, but no store took it',
      facts(aRun(1).at(ago(3)).dumped().failed('github').failed('minio')),
    ],
    ['only the size job is there', facts(aRun(1).at(ago(3)).withJob('database size: 170 MB'))],
  ];
  for (const [why, read] of rows) {
    const plan = verdict(read, SELF);
    assert.deepEqual(
      [plan.action, plan.late, plan.run, plan.stores],
      ['dump', true, null, []],
      why,
    );
  }
});

test('one store is enough for a good copy, whichever it is', () => {
  for (const store of ['github', 'minio', 'second'] as const) {
    const plan = verdict(facts(aRun(1).at(ago(3)).dumped().kept(store)), SELF);
    assert.equal(plan.action, 'none', store);
  }
});

test('a dump that reached no store does not hide the good one before it', () => {
  const lost = aRun(2).at(ago(2)).dumped().failed('github').failed('minio');
  assert.equal(verdict(facts(good(1, 10), lost), SELF).action, 'none');
  assert.equal(verdict(facts(good(1, 21), lost), SELF).action, 'dump');
});

test('a job of a run that is not in the list decides nothing', () => {
  const read = facts(good(1, 26), good(2, 3));
  const runs = read.runs.filter(({ id }) => id !== 2);
  assert.equal(verdict(read, SELF).action, 'none');
  assert.equal(verdict({ ...read, runs }, SELF).action, 'dump');
});

test('a person who starts the run gets a dump, however new the last copy is', () => {
  const plan = verdict(facts(good(1, 1)), { ...SELF, event: 'workflow_dispatch' });
  assert.deepEqual([plan.action, plan.run, plan.stores, plan.late], ['dump', null, [], false]);
  const late = verdict(facts(good(1, 31)), { ...SELF, event: 'workflow_dispatch' });
  assert.deepEqual([late.action, late.late], ['dump', true]);
});

test('a copy that a person asked for counts like a planned one', () => {
  const plan = verdict(facts(good(1, 30), good(2, 3).by('workflow_dispatch')), SELF);
  assert.equal(plan.action, 'none');
});

test('six starts a day make one dump a day', () => {
  const dumps: ReturnType<typeof good>[] = [];
  for (const now of STARTS) {
    const { action } = verdict(facts(...dumps), { ...SELF, now });
    const ended = new Date(now + 5 * 60_000).toISOString();
    if (action === 'dump') dumps.push(good(dumps.length + 1, 0).at(ended));
  }
  assert.equal(dumps.length, 14);
});

test('never a dump at every start: after three tries in 20 hours the next one waits', () => {
  const lost = (id: number, hours: number) => aRun(id).at(ago(hours)).dumped().failed('github');
  const broken = (id: number, hours: number) => aRun(id).at(ago(hours)).dumped('failure');
  const gone = aRun(4).at(ago(1)).dumped(null);
  const off = aRun(5).at(ago(1)).dumped('skipped');
  const old = good(1, 26);
  const rows: [BackupFacts, string][] = [
    [facts(old, lost(2, 9), lost(3, 5)), 'dump'],
    [facts(old, lost(2, 9), lost(3, 5), off), 'dump'],
    [facts(old, lost(2, 9), lost(3, 5), lost(4, 1)), 'none'],
    [facts(old, lost(2, 9), broken(3, 5), gone), 'none'],
    [facts(lost(2, 9), broken(3, 5), aRun(4).at(ago(1)).dumped('cancelled')), 'none'],
    [facts(old, lost(2, 20 - SECOND), lost(3, 5), lost(4, 1)), 'none'],
    [facts(old, lost(2, 20), lost(3, 5), lost(4, 1)), 'dump'],
  ];
  for (const [read, action] of rows) assert.equal(verdict(read, SELF).action, action);
  const person: Self = { ...SELF, event: 'workflow_dispatch' };
  assert.equal(verdict(rows[2]?.[0] ?? facts(), person).action, 'dump', 'a person may always');
});

test('every store down for two weeks: three dumps a day, not six', () => {
  const lost: ReturnType<typeof good>[] = [];
  for (const now of STARTS) {
    const { action } = verdict(facts(...lost), { ...SELF, now });
    const ended = new Date(now + 5 * 60_000).toISOString();
    if (action === 'dump')
      lost.push(
        aRun(lost.length + 1)
          .at(ended)
          .dumped()
          .failed('github'),
      );
  }
  assert.equal(lost.length, 3 * 14);
});
