import { portalSend } from '@/portal';
import {
  meetingHref,
  meetingJoinFor,
  meetingNotice,
  parseMeetingParams,
} from '@/room/FamilyMeetingRoute/family-meeting-route.helpers';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const S = '11111111-1111-4111-8111-111111111111';
const M = '33333333-3333-4333-8333-333333333333';
const link = { studentId: S, meetingId: M };
const PLATFORM = { name: 'livekit' } as never;

test('the route of a meeting and its params, checked', () => {
  expect(meetingHref(link)).toBe(`/meeting/${M}?student=${S}`);
  expect(parseMeetingParams({ id: M, student: S })).toEqual(link);
  expect(parseMeetingParams({ id: M, student: 'x' })).toBeNull();
  expect(parseMeetingParams({ id: 'x', student: S })).toBeNull();
});

test('the notice before the room: a bad link, LiveKit loading, no LiveKit; none once ready', () => {
  expect(meetingNotice(null, { isPending: false, data: PLATFORM })).toBe('missing');
  expect(meetingNotice(link, { isPending: true })).toBe('loading');
  expect(meetingNotice(link, { isPending: false, data: null })).toBe('sdkFailed');
  expect(meetingNotice(link, { isPending: false, data: PLATFORM })).toBeNull();
});

test('the room’s join is the portal’s meeting join, kept as credentials', async () => {
  const joined = { url: 'wss://lk.example', token: 'tk', room: `meeting-${M}`, role: 'guest' as const };
  const join = jest.spyOn(portalSend, 'meetingJoin').mockResolvedValue(joined);
  const credentials = await meetingJoinFor(S)({ kind: 'meeting', id: M });
  expect(join).toHaveBeenCalledWith({ studentId: S, meetingId: M });
  expect(credentials).toMatchObject({ url: 'wss://lk.example', token: 'tk', role: 'guest' });
});
