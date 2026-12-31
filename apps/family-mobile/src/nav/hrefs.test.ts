import { waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { openAlert, PROFILE_HREF, reportHref } from './hrefs';

const mockMark = jest.fn();
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));
let mockInApp = false;
jest.mock('@/portal', () => ({ markReportSeen: (id: string) => mockMark(id) }));
const mockMeeting = jest.fn();
jest.mock('@/room', () => ({
  openMeeting: (open: unknown) => mockMeeting(open),
  roomsInAppNow: async () => mockInApp,
}));
jest.mock('./live-href', () => ({
  liveHref: async (t: { studentId: string; lessonId: string }) =>
    mockInApp ? `/room/${t.lessonId}` : `/child/${t.studentId}`,
}));
let mockRunning = false;
jest.mock('@ab/mobile-kit/room', () => ({ backToRunningRoom: () => mockRunning }));

beforeEach(() => jest.clearAllMocks());

test('a report link carries the student and, when visible, the recording', () => {
  expect(reportHref({ studentId: 's 1', reportId: 'r1' })).toBe('/report/r1?student=s+1');
  expect(reportHref({ studentId: 's1', reportId: 'r1', recordingId: 'v1' })).toBe(
    '/report/r1?student=s1&rec=v1',
  );
});

test('the profile is one pushed page, app/profile', () => {
  expect(PROFILE_HREF).toBe('/profile');
});

test('a bell row opens its report (marked seen), child, package, chat, live lesson or week', async () => {
  openAlert({ screen: 'report', studentId: 's1', reportId: 'r1' });
  expect(mockMark).toHaveBeenCalledWith('r1');
  expect(router.push).toHaveBeenLastCalledWith('/report/r1?student=s1');
  openAlert({ screen: 'child', studentId: 's1' });
  expect(router.push).toHaveBeenLastCalledWith('/child/s1');
  openAlert({ screen: 'package', studentId: 's1' });
  expect(router.push).toHaveBeenLastCalledWith('/package/s1');
  openAlert({ screen: 'chat', studentId: 's1' });
  expect(router.push).toHaveBeenLastCalledWith('/chat/s1');
  openAlert({ screen: 'live', studentId: 's1', lessonId: 'l1' });
  await waitFor(() => expect(router.push).toHaveBeenLastCalledWith('/child/s1'));
  openAlert({ screen: 'schedule' });
  expect(router.navigate).toHaveBeenCalledWith('/schedule');
});

test('«بدأت الحلقة» goes where the lesson is held', async () => {
  mockInApp = true;
  openAlert({ screen: 'live', studentId: 's1', lessonId: 'l1' });
  await waitFor(() => expect(router.push).toHaveBeenLastCalledWith('/room/l1'));
  mockInApp = false;
  openAlert({ screen: 'live', studentId: 's1', lessonId: 'l1' });
  await waitFor(() => expect(router.push).toHaveBeenLastCalledWith('/child/s1'));
});

test('in a lesson already, «بدأت الحلقة» or the chat banner returns to its room, never a second', async () => {
  mockInApp = true;
  mockRunning = true;
  openAlert({ screen: 'live', studentId: 's1', lessonId: 'l1' });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(router.push).not.toHaveBeenCalled();
  mockRunning = false;
  mockInApp = false;
});

test('a room that opened while the way in was read wins over the late answer', async () => {
  openAlert({ screen: 'live', studentId: 's1', lessonId: 'l1' });
  mockRunning = true;
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(router.push).not.toHaveBeenCalled();
  mockRunning = false;
});

test('a started meeting opens the way its card does, in the app or on the web', async () => {
  const meeting = { studentId: 's1', meetingId: 'm1' };
  openAlert({ screen: 'meeting', ...meeting });
  await waitFor(() => expect(mockMeeting).toHaveBeenLastCalledWith({ ...meeting, inApp: false }));
  mockInApp = true;
  openAlert({ screen: 'meeting', ...meeting });
  await waitFor(() => expect(mockMeeting).toHaveBeenLastCalledWith({ ...meeting, inApp: true }));
  mockInApp = false;
});
