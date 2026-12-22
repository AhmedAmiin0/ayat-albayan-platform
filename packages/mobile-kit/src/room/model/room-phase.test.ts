import { answerNotice, nextPhase, type RoomPhase } from './room-phase';

const G = { mic: 'granted', cam: 'granted' } as const;
const start: RoomPhase = { step: 'checking' };
const live: RoomPhase = { step: 'live' };

test('both allowed already: straight to the preview; else the explanation first', () => {
  expect(nextPhase(start, { type: 'checked', answer: G })).toEqual({
    step: 'preview',
    notice: null,
  });
  expect(nextPhase(start, { type: 'checked', answer: { ...G, cam: 'denied' } })).toEqual({
    step: 'permission',
  });
});

test('the answer sets the preview notice: blocked beats denied; skipping has none', () => {
  const ask: RoomPhase = { step: 'permission' };
  expect(nextPhase(ask, { type: 'answered', answer: { mic: 'denied', cam: 'blocked' } })).toEqual({
    step: 'preview',
    notice: 'blocked',
  });
  expect(nextPhase(ask, { type: 'answered', answer: { mic: 'denied', cam: 'granted' } })).toEqual({
    step: 'preview',
    notice: 'denied',
  });
  expect(nextPhase(ask, { type: 'answered', answer: null })).toEqual({
    step: 'preview',
    notice: null,
  });
  expect(answerNotice(G)).toBeNull();
});

test('preview → joining → live, or failed with the message', () => {
  const joining = nextPhase({ step: 'preview', notice: null }, { type: 'join' });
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
    notice: null,
  });
  expect(nextPhase({ step: 'closed', why: 'ended' }, { type: 'retry' })).toEqual({
    step: 'preview',
    notice: null,
  });
  expect(nextPhase(live, { type: 'retry' })).toBe(live);
});

test('a 410 lesson_ended join or one’s own end is final; a drop is dropped', () => {
  const none = { type: 'ended', reopenUntil: null, mayReopen: false } as const;
  const final = { step: 'closed', why: 'endedAll', reopenUntil: null, mayReopen: false };
  expect(nextPhase({ step: 'joining' }, none)).toEqual(final);
  // One's own end-for-all lands live, or after DeleteRoom closed the room.
  expect(nextPhase(live, none)).toEqual(final);
  expect(nextPhase({ step: 'preview', notice: null }, none)).toEqual({
    step: 'preview',
    notice: null,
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
  expect(nextPhase(ended, { type: 'retry' })).toEqual({ step: 'preview', notice: null });
});

test('back from the settings: the preview notice follows the new answer', () => {
  const blocked: RoomPhase = { step: 'preview', notice: 'blocked' };
  expect(nextPhase(blocked, { type: 'rechecked', answer: G })).toEqual({
    step: 'preview',
    notice: null,
  });
  expect(nextPhase(live, { type: 'rechecked', answer: G })).toBe(live);
});
