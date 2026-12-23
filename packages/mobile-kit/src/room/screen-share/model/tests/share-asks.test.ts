import { EMPTY_ASKS, shareAsks } from '../share-asks';
import type { AskInput, AskState } from '../share.types';

const GUEST = { identity: 'guest-1', role: 'guest' } as const;
const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;
const run = (inputs: AskInput[], from: AskState = EMPTY_ASKS) => inputs.reduce(shareAsks, from);
const message = (msg: AskInput & { kind: 'message' }) => msg;

test('a guest’s screen request waits once for the staff; repeats are one ask', () => {
  const ask = message({
    kind: 'message',
    msg: { t: 'request', what: 'screen' },
    from: GUEST,
    me: 't',
  });
  expect(run([ask, ask]).pending).toEqual(['guest-1']);
});

test('staff requests, other kinds and a sales deny change nothing', () => {
  const state = run([
    { kind: 'message', msg: { t: 'request', what: 'screen' }, from: TEACHER, me: 'x' },
    { kind: 'message', msg: { t: 'request', what: 'draw' }, from: GUEST, me: 'x' },
  ]);
  expect(state).toEqual(EMPTY_ASKS);
  const asked = run([{ kind: 'asked' }]);
  const sales = { identity: 's', role: 'sales' } as const;
  const deny = { t: 'deny', who: 'me', what: 'screen' } as const;
  expect(run([{ kind: 'message', msg: deny, from: sales, me: 'me' }], asked)).toBe(asked);
});

test('a deny clears the ask for every staff member and tells the guest who asked', () => {
  const ask = { t: 'request', what: 'screen' } as const;
  const deny = { t: 'deny', who: 'guest-1', what: 'screen' } as const;
  const staff = run([
    { kind: 'message', msg: ask, from: GUEST, me: 't' },
    { kind: 'message', msg: deny, from: TEACHER, me: 't' },
  ]);
  expect(staff.pending).toEqual([]);
  const guest = run([
    { kind: 'asked' },
    { kind: 'message', msg: deny, from: TEACHER, me: 'guest-1' },
  ]);
  expect(guest.mine).toBe('denied');
});

test('the guest’s own ask: pending, then granted or dismissed back to idle', () => {
  expect(run([{ kind: 'asked' }]).mine).toBe('pending');
  expect(run([{ kind: 'asked' }, { kind: 'granted' }]).mine).toBe('idle');
  const denied = { ...EMPTY_ASKS, mine: 'denied' } as const;
  expect(run([{ kind: 'dismissed' }], denied).mine).toBe('idle');
  expect(run([{ kind: 'dismissed' }], { ...EMPTY_ASKS, mine: 'pending' }).mine).toBe('pending');
});

test('an answered ask is settled on this phone only', () => {
  const state = { ...EMPTY_ASKS, pending: ['guest-1', 'guest-2'] };
  expect(run([{ kind: 'settled', identity: 'guest-1' }], state).pending).toEqual(['guest-2']);
});

test('a new identity (a rejoin) starts over: no own ask, no one waiting', () => {
  const state = { pending: ['guest-1'], mine: 'pending' } as const;
  expect(run([{ kind: 'reset' }], state)).toEqual(EMPTY_ASKS);
});
