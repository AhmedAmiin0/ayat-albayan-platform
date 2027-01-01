import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { meetingRefusal, refusedByTheClock } from './index';

const words = {
  notOpen: 'not open',
  notOpenAt: 'opens {when}',
  closed: 'closed',
  forbidden: 'not allowed',
};
const said = (error: unknown) =>
  meetingRefusal(error, { words, whenText: (iso) => iso.slice(11, 16) });
const refused = (status: number, body: object | null) => said(new ApiError(status, body));

describe('meetingRefusal: a refused join in a meeting’s words', () => {
  it('not open yet names when it opens', () => {
    const body = { code: 'join_not_open_yet', opens_at: '2026-12-18T13:45:00.000Z' };
    expect(refused(403, body)).toBe('opens 13:45');
  });

  it.each([undefined, null, '', 'soon'])('opens_at %j: not open yet, with no time', (opens_at) => {
    expect(refused(403, { code: 'join_not_open_yet', opens_at })).toBe('not open');
  });

  it('closed and not allowed have their own lines; a 403 with no code is not allowed', () => {
    expect(refused(410, { code: 'join_closed' })).toBe('closed');
    expect(refused(403, { code: 'forbidden' })).toBe('not allowed');
    expect(refused(403, null)).toBe('not allowed');
  });

  it('any other failure has no words of a meeting', () => {
    expect(refused(410, { code: 'meeting_ended' })).toBeNull();
    expect(refused(500, null)).toBeNull();
    expect(said(new Error('offline'))).toBeNull();
    expect(said(null)).toBeNull();
  });
});

describe('refusedByTheClock', () => {
  it.each([
    ['join_not_open_yet', true],
    ['join_closed', true],
    ['meeting_ended', true],
    ['forbidden', false],
    ['removed_from_room', false],
  ])('%s: %s', (code, byTheClock) => {
    expect(refusedByTheClock(new ApiError(403, { code }))).toBe(byTheClock);
  });

  it('a failure with no answer is not', () => {
    expect(refusedByTheClock(new Error('offline'))).toBe(false);
  });
});
