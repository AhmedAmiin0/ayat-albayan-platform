import { allowedSince, nextPhase, type RoomPhase } from './room-phase';

const G = { mic: 'granted', cam: 'granted' } as const;
const start: RoomPhase = { step: 'checking' };
const live: RoomPhase = { step: 'live' };

test('both allowed already: straight to the preview; else the explanation first', () => {
  expect(nextPhase(start, { type: 'checked', answer: G })).toEqual({
    step: 'preview',
    asked: false,
  });
  const answer = { ...G, cam: 'denied' } as const;
  expect(nextPhase(start, { type: 'checked', answer })).toEqual({ step: 'permission', answer });
});

test('an answer of the phone is carried into the preview; skipping it is none', () => {
  const answer = { mic: 'denied', cam: 'blocked' } as const;
  const ask: RoomPhase = { step: 'permission', answer };
  expect(nextPhase(ask, { type: 'answered', answer })).toEqual({ step: 'preview', asked: true });
  expect(nextPhase(ask, { type: 'answered', answer: null })).toEqual({
    step: 'preview',
    asked: false,
  });
});

test('allowed since the permission step opened: a device that was not, and now is', () => {
  const answer = { mic: 'granted', cam: 'denied' } as const;
  const ask: RoomPhase = { step: 'permission', answer };
  expect(allowedSince(ask, answer)).toBe(false);
  expect(allowedSince(ask, G)).toBe(true);
  const both: RoomPhase = { step: 'permission', answer: { mic: 'denied', cam: 'denied' } };
  expect(allowedSince(both, { mic: 'granted', cam: 'denied' })).toBe(true);
  expect(allowedSince(live, G)).toBe(false);
});

test('preview → joining → live, or failed with the message', () => {
  const joining = nextPhase({ step: 'preview', asked: false }, { type: 'join' });
  expect(joining).toEqual({ step: 'joining' });
  expect(nextPhase(joining, { type: 'joined' })).toEqual(live);
  expect(nextPhase(joining, { type: 'failed', message: 'x' })).toEqual({
    step: 'failed',
    message: 'x',
  });
});

test('LiveKit closing the room: ended, removed, duplicate; reconnecting stays live', () => {
  expect(nextPhase(live, { type: 'status', status: 'reconnecting' })).toBe(live);
  expect(nextPhase(live, { type: 'status', status: 'ended' })).toEqual({
    step: 'closed',
    why: 'ended',
  });
  expect(nextPhase(live, { type: 'status', status: 'removed' })).toEqual({
    step: 'closed',
    why: 'removed',
  });
  expect(nextPhase(live, { type: 'status', status: 'duplicate' })).toEqual({
    step: 'closed',
    why: 'duplicate',
  });
});

test('late events never move a step back', () => {
  const left = nextPhase(live, { type: 'leave' });
  expect(left).toEqual({ step: 'closed', why: 'left' });
  expect(nextPhase(left, { type: 'status', status: 'ended' })).toBe(left);
  expect(nextPhase(left, { type: 'leave' })).toBe(left);
  expect(nextPhase(live, { type: 'joined' })).toBe(live);
  expect(nextPhase(live, { type: 'checked', answer: G })).toBe(live);
  expect(nextPhase({ step: 'failed', message: 'x' }, { type: 'joined' })).toEqual({
    step: 'failed',
    message: 'x',
  });
  expect(nextPhase(start, { type: 'status', status: 'ended' })).toBe(start);
});

test('retry goes back to the preview from a failure or a closed room only', () => {
  expect(nextPhase({ step: 'failed', message: 'x' }, { type: 'retry' })).toEqual({
    step: 'preview',
    asked: false,
  });
  expect(nextPhase({ step: 'closed', why: 'ended' }, { type: 'retry' })).toEqual({
    step: 'preview',
    asked: false,
  });
  expect(nextPhase(live, { type: 'retry' })).toBe(live);
});

test('a 410 lesson_ended join or one’s own end is final; a drop is dropped', () => {
  const none = { type: 'ended', reopenUntil: null, mayReopen: false } as const;
  const final = { step: 'closed', why: 'endedAll', reopenUntil: null, mayReopen: false };
  expect(nextPhase({ step: 'joining' }, none)).toEqual(final);
  // One's own end-for-all lands live, or after DeleteRoom closed the room.
  expect(nextPhase(live, none)).toEqual(final);
  expect(nextPhase({ step: 'preview', asked: false }, none)).toEqual({
    step: 'preview',
    asked: false,
  });
  expect(nextPhase(live, { type: 'status', status: 'dropped' })).toEqual({
    step: 'closed',
    why: 'dropped',
  });
});

test('an end while the lesson time runs keeps until when and who may reopen; a retry leaves', () => {
  const until = '2026-10-05T17:00:00.000Z';
  const ended = nextPhase(live, { type: 'ended', reopenUntil: until, mayReopen: true });
  expect(ended).toEqual({ step: 'closed', why: 'endedAll', reopenUntil: until, mayReopen: true });
  expect(nextPhase(ended, { type: 'retry' })).toEqual({ step: 'preview', asked: false });
});

test('asked again in the preview or back from the settings: it counts there only', () => {
  const preview: RoomPhase = { step: 'preview', asked: false };
  expect(nextPhase(preview, { type: 'rechecked' })).toEqual({ step: 'preview', asked: true });
  expect(nextPhase(live, { type: 'rechecked' })).toBe(live);
});
