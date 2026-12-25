import { joinProblem, keptAnswer, problemAfter, problemOf, refusalOf } from './mic-problem';

const G = { mic: 'granted', cam: 'granted' } as const;
const ON = { mic: true, cam: true };

test('a refused permission is the problem; a grant is none', () => {
  expect(problemOf('granted')).toBeNull();
  expect(problemOf('denied')).toBe('denied');
  expect(problemOf('blocked')).toBe('blocked');
});

test('after turning it on: none, only the settings help, or it did not start', () => {
  expect(problemAfter('done')).toBeNull();
  expect(problemAfter('refused')).toBe('blocked');
  expect(problemAfter('failed')).toBe('failed');
});

test('joining: the refusal first, then how turning it on went', () => {
  expect(joinProblem({ ...G, mic: 'denied' }, ON, 'done')).toBe('denied');
  expect(joinProblem(G, ON, 'failed')).toBe('failed');
  expect(joinProblem(G, ON, 'done')).toBeNull();
});

test('joining with the microphone left off is no problem, whatever is allowed', () => {
  const off = { mic: false, cam: true };
  expect(joinProblem({ ...G, mic: 'blocked' }, off, 'done')).toBeNull();
});

test('a later check cannot tell blocked from denied: blocked stays until it is allowed', () => {
  const blocked = { mic: 'blocked', cam: 'blocked' } as const;
  expect(keptAnswer(blocked, { mic: 'denied', cam: 'denied' })).toEqual(blocked);
  expect(keptAnswer(blocked, { mic: 'granted', cam: 'denied' })).toEqual({
    mic: 'granted',
    cam: 'blocked',
  });
  const denied = { mic: 'denied', cam: 'denied' } as const;
  expect(keptAnswer(G, denied)).toEqual(denied);
});

test('what the phone refuses now, of what is wanted: one device, or both in one', () => {
  const NO = { mic: 'denied', cam: 'denied' } as const;
  expect(refusalOf(G, ON)).toBeNull();
  expect(refusalOf(NO, ON)).toEqual({ devices: 'both', why: 'denied' });
  expect(refusalOf({ ...G, mic: 'blocked' }, ON)).toEqual({ devices: 'mic', why: 'blocked' });
  expect(refusalOf({ ...G, cam: 'denied' }, ON)).toEqual({ devices: 'cam', why: 'denied' });
});

test('one of the two blocked: only the settings help, for both', () => {
  expect(refusalOf({ mic: 'denied', cam: 'blocked' }, ON)).toEqual({
    devices: 'both',
    why: 'blocked',
  });
});

test('a device left off on purpose is not named', () => {
  const NO = { mic: 'blocked', cam: 'denied' } as const;
  expect(refusalOf(NO, { mic: false, cam: true })).toEqual({ devices: 'cam', why: 'denied' });
  expect(refusalOf(NO, { mic: false, cam: false })).toBeNull();
});
