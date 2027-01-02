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
const mockHref = jest.fn();
jest.mock('./live-href', () => ({ liveHref: (t: unknown) => mockHref(t) }));
interface Live {
  studentId: string;
  lessonId: string;
}
let mockRunning = false;
jest.mock('@ab/mobile-kit/room', () => ({ backToRunningRoom: () => mockRunning }));

beforeEach(() => {
  jest.clearAllMocks();
  mockHref.mockImplementation(async (t: Live) =>
    mockInApp ? `/room/${t.lessonId}` : `/child/${t.studentId}`,
  );
});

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
  expect(router.navigate).toHaveBeenLastCalledWith('/chat/s1');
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

test('two taps while the way in is read open one screen; a later tap opens again', async () => {
  const live = { screen: 'live', studentId: 's1', lessonId: 'l1' } as const;
  const read = Promise.withResolvers<string>();
  mockHref.mockReturnValueOnce(read.promise);
  openAlert(live);
  openAlert(live);
  read.resolve('/room/l1');
  await waitFor(() => expect(router.push).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(router.push).toHaveBeenCalledTimes(1);
  openAlert(live);
  await waitFor(() => expect(router.push).toHaveBeenCalledTimes(2));
});

test('a way in that could not be read does not block the next tap', async () => {
  const live = { screen: 'live', studentId: 's1', lessonId: 'l1' } as const;
  mockHref.mockRejectedValueOnce(new Error('no storage'));
  openAlert(live);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(router.push).not.toHaveBeenCalled();
  openAlert(live);
  await waitFor(() => expect(router.push).toHaveBeenCalledWith('/child/s1'));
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
