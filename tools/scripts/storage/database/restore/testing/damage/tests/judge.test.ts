// What counts as «this damage was found»: red, for this reason and for no other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Compared } from '../damage.types.ts';
import { faultsOfCompare, faultsOfSentence, greenFaults } from '../judge.ts';

const compared = (changes: Partial<Compared> = {}): Compared => ({
  status: 1,
  log: 'tables compared: 140\nauth.users: 1 row less\n',
  report: 'rows=1\ncounters=0\nlinks=2\n',
  ...changes,
});

test('red with exactly the expected numbers is found; a kind without a number is 0', () => {
  assert.deepEqual(faultsOfCompare(compared(), { rows: 1, links: 2 }), []);
});

test('a comparison that stays green has missed the damage', () => {
  const missed = faultsOfCompare(compared({ status: 0, report: 'rows=0\n' }), { rows: 1 });
  assert.deepEqual(missed, ['ended with 0, not 1', 'found nothing, not rows 1']);
});

test('red for another reason, or for one reason more, is not found', () => {
  const report = 'rows=1\npolicies=1\n';
  const other = faultsOfCompare(compared({ report }), { policies: 1 });
  assert.deepEqual(other, ['found policies 1, rows 1, not policies 1']);
  const fewer = faultsOfCompare(compared({ report }), { rows: 2, policies: 1 });
  assert.deepEqual(fewer, ['found policies 1, rows 1, not policies 1, rows 2']);
});

test('a program that broke down is not a program that found something', () => {
  for (const status of [2, 127, null])
    assert.deepEqual(faultsOfCompare(compared({ status }), { rows: 1, links: 2 }), [
      `ended with ${String(status)}, not 1`,
    ]);
});

test('a report that is empty, unreadable or names an unknown kind is never taken for a number', () => {
  for (const report of ['', 'rows', 'rows=', 'rows=-1', 'rows=1.5', 'colours=1', 'rows=1\nrows=2'])
    assert.deepEqual(
      faultsOfCompare(compared({ report }), { rows: 1 }),
      ['the file REPORT cannot be read'],
      report,
    );
});

test('a value of a row in the public log is a fault of its own', () => {
  for (const value of [
    'restore-4@e2e.local',
    '+966500000902',
    'a0000000-0000-4000-8000-000000000004',
    'wamid.INVENTED2',
  ])
    assert.deepEqual(
      faultsOfCompare(compared({ log: `row ${value} is away` }), { rows: 1, links: 2 }),
      ['the log shows a value of a row'],
      value,
    );
});

test('green means ended well and found nothing', () => {
  assert.deepEqual(greenFaults(compared({ status: 0, report: 'rows=0\nlinks=0\n' })), []);
  assert.deepEqual(greenFaults(compared({ status: 0 })), ['found links 2, rows 1, not nothing']);
  assert.deepEqual(greenFaults(compared({ report: 'rows=0\n' })), ['ended with 1, not 0']);
});

test('a program that answers in words must be red and say them', () => {
  const log = '::error::this copy has no list of migrations';
  assert.deepEqual(faultsOfSentence({ status: 1, log }, 'no list of migrations'), []);
  assert.deepEqual(faultsOfSentence({ status: 1, log }, 'no logins'), ['does not say «no logins»']);
  assert.deepEqual(faultsOfSentence({ status: 0, log: 'opened' }, 'no logins'), [
    'ended with 0, not 1',
    'does not say «no logins»',
  ]);
});
