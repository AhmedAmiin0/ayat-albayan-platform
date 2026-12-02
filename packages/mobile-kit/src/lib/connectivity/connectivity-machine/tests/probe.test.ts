import { initialConnState, probeOutcome, reduceConn } from '../connectivity-machine';

const online = initialConnState;
const connecting = reduceConn(online, { type: 'networkFailure', at: 1000 });
const later = reduceConn(online, { type: 'networkFailure', at: 2000 });

test.each([
  {
    name: 'an answer while connecting',
    asked: connecting,
    now: connecting,
    ok: true,
    out: 'reached',
  },
  { name: 'an answer while online', asked: online, now: online, ok: true, out: 'done' },
  {
    name: 'no answer to the foreground check',
    asked: online,
    now: online,
    ok: false,
    out: 'failOnline',
  },
  {
    name: 'no answer while connecting',
    asked: connecting,
    now: connecting,
    ok: false,
    out: 'retry',
  },
  {
    name: 'the state left connecting meanwhile',
    asked: connecting,
    now: online,
    ok: true,
    out: 'stale',
  },
  {
    name: 'a new failure restarted the loop',
    asked: connecting,
    now: later,
    ok: false,
    out: 'stale',
  },
])('$name → $out', ({ asked, now, ok, out }) => {
  expect(probeOutcome(asked, now, ok)).toBe(out);
});
