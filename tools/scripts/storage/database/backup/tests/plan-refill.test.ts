// Which stores missed the file of the newest dump? They get that same file, never a new dump.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BackupFacts, Self, Store } from '../plan/index.ts';
import { STEPS, verdict } from '../plan/index.ts';
import { ago, aRun, facts, SELF } from '../testing/plan.builder.ts';

const dump = (hours = 8) => aRun(5).at(ago(hours)).dumped();
const refill = (id: number, hours: number) => aRun(id).at(ago(hours));
const minioMissed = dump().kept('github', 'second').failed('minio');
/** The days before, which show the stores that are set up. */
const before = (...stores: Store[]) =>
  aRun(1)
    .at(ago(30))
    .dumped()
    .kept('github', ...stores);

const NOTHING = ['none', null, []];
const asked = (read: BackupFacts, self = SELF) => {
  const { action, run, stores } = verdict(read, self);
  return [action, run, stores];
};

test('a store whose step ended badly is behind; a skipped one is not set up', () => {
  const rows: [string | null, unknown[]][] = [
    ['failure', ['refill', 5, ['minio']]],
    ['cancelled', ['refill', 5, ['minio']]],
    ['timed_out', ['refill', 5, ['minio']]],
    ['skipped', NOTHING],
    ['success', NOTHING],
    [null, NOTHING],
  ];
  for (const [conclusion, expected] of rows) {
    const read = facts(dump().kept('github').failed('minio', conclusion));
    assert.deepEqual(asked(read), expected, String(conclusion));
  }
});

test('a job that was cut off: a store that never got its turn is behind too', () => {
  const both = ['refill', 5, ['minio', 'second']];
  const rows: [string | null, string | null, unknown[]][] = [
    ['cancelled', 'skipped', both],
    ['cancelled', null, both],
    ['timed_out', 'skipped', both],
    ['timed_out', null, both],
    ['failure', 'skipped', ['refill', 5, ['minio']]],
    ['success', 'skipped', ['refill', 5, ['minio']]],
    [null, 'skipped', ['refill', 5, ['minio']]],
    [null, null, ['refill', 5, ['minio']]],
  ];
  for (const [ended, second, expected] of rows) {
    const cut = dump().kept('github').failed('minio', 'cancelled').failed('second', second);
    assert.deepEqual(
      asked(facts(before('minio', 'second'), cut.ended(ended))),
      expected,
      `${String(ended)} / ${String(second)}`,
    );
  }
});

test('cut off, and no run in the list ever reached the store: it is not set up, not behind', () => {
  const cut = dump().kept('github').failed('minio', 'cancelled').failed('second', 'skipped');
  const never = aRun(2).at(ago(50)).dumped().kept('minio').failed('second', 'skipped');
  for (const list of [[], [before('minio')], [never]])
    assert.deepEqual(asked(facts(...list, cut.ended('cancelled'))), ['refill', 5, ['minio']]);
  const down = aRun(2).at(ago(50)).dumped().kept('github').failed('second');
  const both = ['refill', 5, ['minio', 'second']];
  assert.deepEqual(asked(facts(down, cut.ended('cancelled'))), both, 'down is set up too');
});

test('cut off after a store had the file, or in a job without its step: not behind', () => {
  assert.deepEqual(asked(facts(dump().kept('github', 'minio').ended('cancelled'))), NOTHING);
  const read = facts(dump().kept('github', 'minio', 'second').ended('timed_out'));
  assert.deepEqual(asked(read), NOTHING);
  const noStep = facts(
    before('minio', 'second'),
    dump().kept('github', 'minio').ended('cancelled'),
  );
  assert.deepEqual(asked(noStep), NOTHING);
});

test('both private stores can be behind at once', () => {
  const read = facts(dump().kept('github').failed('second').failed('minio'));
  assert.deepEqual(asked(read), ['refill', 5, ['minio', 'second']]);
});

test('a run of the old workflow has no step for the second company: nothing is owed to it', () => {
  assert.deepEqual(asked(facts(dump().kept('github', 'minio'))), NOTHING);
});

test('only GitHub missed the file: the next dump fills it', () => {
  assert.deepEqual(asked(facts(dump().failed('github').kept('minio', 'second'))), NOTHING);
});

test('GitHub did not keep the file, so there is nothing to give to the others', () => {
  for (const conclusion of ['failure', 'cancelled', 'skipped', null]) {
    const read = facts(dump().failed('github', conclusion).kept('minio').failed('second'));
    assert.deepEqual(asked(read), NOTHING, String(conclusion));
  }
});

test('a later run that brought the file settles it, for that store only', () => {
  assert.deepEqual(asked(facts(minioMissed, refill(6, 4).kept('minio'))), NOTHING);
  const both = dump().kept('github').failed('minio').failed('second');
  const half = refill(6, 4).kept('second').failed('minio');
  assert.deepEqual(asked(facts(both, half)), ['refill', 5, ['minio']]);
});

test('a refill that failed is tried again, from the run that made the dump', () => {
  const read = facts(minioMissed, refill(6, 4).failed('minio'), refill(7, 1).failed('minio'));
  assert.deepEqual(asked(read), ['refill', 5, ['minio']]);
});

test('a refill counts by the time of its step, also when an old run was started again', () => {
  const older = refill(9, 12).kept('minio');
  assert.deepEqual(asked(facts(older, minioMissed)), ['refill', 5, ['minio']], 'an older file');
  const again = refill(2, 3).created(ago(90)).kept('minio');
  assert.deepEqual(asked(facts(again, minioMissed)), NOTHING);
});

test('the slow copy of an older dump does not settle the newest one', () => {
  const read = facts(minioMissed, refill(4, 7.9).dumped().kept('minio'));
  const jobs = read.jobs.map((job) => ({
    ...job,
    steps: job.steps.map((step) =>
      job.run_id === 4 && step.name === STEPS.dump ? { ...step, completed_at: ago(8.1) } : step,
    ),
  }));
  assert.deepEqual(asked({ ...read, jobs }), ['refill', 5, ['minio']]);
});

test('a dump that was started again: the latest attempt speaks', () => {
  const read = facts(dump().created(ago(9)).kept('github', 'minio'));
  assert.deepEqual(asked(read), NOTHING);
});

test('a later dump that reached no store does not settle anything', () => {
  const lost = refill(6, 4).dumped().failed('github').failed('minio').failed('second');
  assert.deepEqual(asked(facts(minioMissed, lost)), ['refill', 5, ['minio']]);
});

test('from 20 hours on, and for a person, a new dump replaces the refill', () => {
  const old = dump(20).kept('github').failed('minio');
  assert.deepEqual(asked(facts(old)), ['dump', null, []]);
  const person: Self = { ...SELF, event: 'workflow_dispatch' };
  assert.deepEqual(asked(facts(minioMissed), person), ['dump', null, []]);
});
