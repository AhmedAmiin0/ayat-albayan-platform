// The one sentence that the public log shows for each decision.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BackupFacts, Self } from '../plan/index.ts';
import { verdict } from '../plan/index.ts';
import { ago, aRun, facts, SELF } from '../testing/plan.builder.ts';

const dump = (hours = 8.9) => aRun(5).at(ago(hours)).dumped();
const PERSON: Self = { ...SELF, event: 'workflow_dispatch' };

const ROWS: [BackupFacts, Self, string][] = [
  [facts(dump().kept('github')), PERSON, 'a person started this run: a new dump is made'],
  [facts(), SELF, 'no good copy in the runs that were read: a new dump is made'],
  [
    facts(dump(23.9).kept('github')),
    SELF,
    'the newest good copy, 23 h old, is no longer fresh: a new dump is made',
  ],
  [
    facts(...[2, 6, 10].map((hours) => aRun(hours).at(ago(hours)).dumped('failure'))),
    SELF,
    'no good copy in the runs that were read, but 3 tries in the last 20 h gave none:' +
      ' the next one waits, each costs traffic',
  ],
  [
    facts(dump().kept('github').failed('minio')),
    SELF,
    'the newest good copy, 8 h old, is missing at MinIO: the same file goes there',
  ],
  [
    facts(dump().kept('github').failed('minio').failed('second')),
    SELF,
    'the newest good copy, 8 h old, is missing at MinIO and the second company:' +
      ' the same file goes there',
  ],
  [
    facts(dump().failed('github').kept('minio').failed('second')),
    SELF,
    'the newest good copy, 8 h old, was not kept at GitHub to be given again:' +
      ' the next dump fills the gaps',
  ],
  [
    facts(dump().kept('github', 'minio')),
    SELF,
    'the newest good copy, 8 h old, is not missing anywhere: nothing to do',
  ],
];

test('each decision says why in one plain sentence', () => {
  for (const [read, self, reason] of ROWS) assert.equal(verdict(read, self).reason, reason);
});

test('no text that came from outside reaches the sentence', () => {
  const run = aRun(5).at(ago(8)).dumped().kept('github').failed('minio');
  const { reason } = verdict(facts(run.withJob('INJECTED\naction=dump')), SELF);
  assert.match(reason, /^[A-Za-z0-9 ,:]+$/);
  assert.doesNotMatch(reason, /INJECTED/);
});
