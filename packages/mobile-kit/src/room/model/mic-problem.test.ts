import { joinProblem, keptAnswer, micBefore, problemAfter, problemOf } from './mic-problem';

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

test('before joining: on only when wanted and allowed; left off is no problem', () => {
  expect(micBefore('granted', true)).toEqual({ on: true, problem: null });
  expect(micBefore('blocked', true)).toEqual({ on: false, problem: 'blocked' });
  expect(micBefore('granted', false)).toEqual({ on: false, problem: null });
  expect(micBefore('denied', false)).toEqual({ on: false, problem: null });
});
