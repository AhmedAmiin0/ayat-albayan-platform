import { ApiError, t } from '@ab/mobile-kit';
import { inviteError } from '@/meetings/invite/invite-text';
import {
  confirmTone,
  manageError,
  manageOf,
  meetingError,
  meetingsBase,
  meetingWhen,
} from './meeting-text';

test('the time is on the Riyadh clock with Western digits', () => {
  expect(meetingWhen('2026-10-05T11:30:00.000Z', 'Asia/Riyadh', '24')).toMatch(/14:30/);
  expect(meetingWhen('2026-10-05T11:30:00.000Z', 'UTC', '24')).toMatch(/11:30/);
});

test('a coded refusal reads in words; the rest is the generic line', () => {
  expect(meetingError(new ApiError(410, { code: 'meeting_ended' }), '24', 'Asia/Riyadh')).toBe(t.classroom.error.meeting_ended);
  expect(meetingError(new ApiError(404, { code: 'meeting_not_found' }), '24', 'Asia/Riyadh')).toBe(t.classroom.error.meeting_not_found);
  expect(meetingError(new Error('x'), '24', 'Asia/Riyadh')).toBe(t.meetings.internal.actionError);
});

test('recordings open in the tree that shows the meeting', () => {
  expect(meetingsBase('teacher')).toBe('/teacher/more');
  expect(meetingsBase('assistant')).toBe('/assistant/lessons');
  expect(meetingsBase('sales')).toBe('/sales/more');
  expect(meetingsBase('(tabs)')).toBe('/more/live');
  expect(meetingsBase(undefined)).toBe('/more/live');
});

test('only an open, not cancelled meeting of mine is managed; a scheduled one may move', () => {
  const mine = { state: 'open', can_manage: true, cancelled_at: null, starts_at: '2026-10-20T14:00:00.000Z' } as const;
  expect(manageOf(mine)).toEqual({ manage: true, startsAt: '2026-10-20T14:00:00.000Z' });
  expect(manageOf({ ...mine, starts_at: null })).toEqual({ manage: true, startsAt: null });
  expect(manageOf({ ...mine, cancelled_at: '2026-10-10T00:00:00Z' })).toEqual({ manage: false, startsAt: null });
  expect(manageOf({ ...mine, can_manage: false })).toEqual({ manage: false, startsAt: null });
  expect(manageOf({ ...mine, state: 'ended' })).toEqual({ manage: false, startsAt: null });
});

test('a refused join reads in a meeting\u2019s words, before the classroom lines', () => {
  const R = t.meetings.internal.refusal;
  const early = meetingError(new ApiError(403, { code: 'join_not_open_yet', opens_at: '2026-10-05T11:30:00.000Z' }), '24', 'Asia/Riyadh');
  expect(early).toBe(R.notOpenAt.replace('{when}', meetingWhen('2026-10-05T11:30:00.000Z', 'Asia/Riyadh', '24')));
  expect(early).toMatch(/14:30/);
  expect(meetingError(new ApiError(403, { code: 'join_not_open_yet', opens_at: '2026-10-05T11:30:00.000Z' }), '24', 'UTC')).toMatch(/11:30/);
  expect(meetingError(new ApiError(403, { code: 'join_not_open_yet' }), '24', 'Asia/Riyadh')).toBe(R.notOpen);
  expect(meetingError(new ApiError(410, { code: 'join_closed' }), '24', 'Asia/Riyadh')).toBe(R.closed);
  expect(meetingError(new ApiError(403, { statusCode: 403, message: 'Forbidden' }), '24', 'Asia/Riyadh')).toBe(R.forbidden);
  expect(meetingError(new ApiError(403, null), '24', 'Asia/Riyadh')).toBe(R.forbidden);
  for (const line of [early, R.notOpen, R.closed, R.forbidden]) {
    expect(line).not.toContain('الحلقة');
    expect(line).not.toMatch(/\b15\b/);
  }
});

test('a refused cancel reads in invite words before a refused end or link', () => {
  const clock = { cycle: '24', tz: 'UTC' } as const;
  const ended = new ApiError(410, { code: 'meeting_ended' });
  expect(manageError({ plain: null, cancel: null }, clock)).toBeNull();
  expect(manageError({ plain: ended, cancel: null }, clock)).toBe(t.classroom.error.meeting_ended);
  expect(manageError({ plain: new Error('x'), cancel: ended }, clock)).toBe(inviteError(ended));
});

test('the confirm strip is danger for a destructive step, else quiet beside Enter', () => {
  expect(confirmTone(true, true)).toBe('danger');
  expect(confirmTone(true, false)).toBe('danger');
  expect(confirmTone(false, true)).toBe('secondary');
  expect(confirmTone(false, false)).toBeUndefined();
});
