import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { CreateMeeting } from '@/meetings/create/CreateMeeting';
import { MeetingActions } from './MeetingActions';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

let mockSegments: string[] = ['(tabs)'];
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useSegments: () => mockSegments }));
const mockApiSend = jest.fn();
const mockApiFetch = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((...args: unknown[]) => mockApiFetch(...args)));
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...args)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const meeting = {
  id: 'm1',
  title: 'x',
  state: 'open',
  can_manage: true,
  can_join: true,
  created_by: 'u',
  created_at: '2026-10-05T11:30:00.000Z',
  ends_at: null,
  starts_at: null,
  planned_end_at: null,
  cancelled_at: null,
  window: null,
  invitees_count: 0,
  my_invite: null,
} as const;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
beforeEach(() => {
  jest.clearAllMocks();
  mockSegments = ['(tabs)'];
  mockApiFetch.mockResolvedValue({ permissions: [] });
});

test.each([
  [['(tabs)'], '/more/live/meetings/m1'],
  [['teacher'], '/teacher/more/meetings/m1'],
])('recordings opens the route of the current stack %j', async (segments, path) => {
  mockSegments = segments;
  await renderWithQuery(<MeetingActions meeting={meeting} tz="Asia/Riyadh" />, createTestQueryClient({ meFromApi: true }));
  await press(t.classroom.recordings.title);
  expect(router.push).toHaveBeenCalledWith(path);
});

test('cancel is ignored while ending is in flight', async () => {
  mockApiSend.mockReturnValue(new Promise(() => undefined));
  await renderWithQuery(<MeetingActions meeting={meeting} tz="Asia/Riyadh" />, createTestQueryClient({ meFromApi: true }));
  await press(t.meetings.internal.end);
  await press(t.mobileClassroom.endAction);
  await waitFor(() => expect(screen.getByRole('button', { name: t.mobileClassroom.endAction }).props.accessibilityState.busy).toBe(true));
  await press(t.common.cancel);
  expect(screen.getByText(t.mobileClassroom.endConfirm)).toBeTruthy();
});

test('a failed end is cleared when a new link is asked for', async () => {
  mockApiSend.mockRejectedValueOnce(new ApiError(500, null));
  await renderWithQuery(<MeetingActions meeting={meeting} tz="Asia/Riyadh" />, createTestQueryClient({ meFromApi: true }));
  await press(t.meetings.internal.end);
  await press(t.mobileClassroom.endAction);
  expect(await screen.findByText(t.meetings.internal.actionError)).toBeTruthy();
  await press(t.meetings.internal.newLink);
  await waitFor(() => expect(screen.queryByText(t.meetings.internal.actionError)).toBeNull());
});

test('a cancel refused because the meeting ended says so and refreshes the list', async () => {
  mockApiSend.mockRejectedValueOnce(new ApiError(410, { code: 'meeting_ended' }));
  const client = createTestQueryClient({ meFromApi: true });
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  await renderWithQuery(<MeetingActions meeting={{ ...meeting, starts_at: '2026-10-20T14:00:00.000Z' }} tz="Asia/Riyadh" />, client);
  await press(t.meetingInvites.list.cancel);
  await press(t.meetingInvites.list.cancel);
  expect(await screen.findByText(t.classroom.error.meeting_ended)).toBeTruthy();
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['meetings'] });
});

test('a join refused as not open yet names the opening time on the viewer clock (UTC)', async () => {
  mockApiSend.mockRejectedValueOnce(new ApiError(403, { code: 'join_not_open_yet', opens_at: '2026-10-05T11:30:00.000Z' }));
  await renderWithQuery(<MeetingActions meeting={meeting} tz="UTC" />, createTestQueryClient({ meFromApi: true }));
  await press(t.meetings.internal.enter);
  expect(await screen.findByText(/11:30/)).toBeTruthy();
  expect(screen.queryByText(/14:30/)).toBeNull();
});

test('«اجتماع جديد» needs meetings.write', async () => {
  mockApiFetch.mockResolvedValue({ permissions: ['meetings.read'] });
  await renderWithQuery(<CreateMeeting />, createTestQueryClient({ meFromApi: true }));
  await waitFor(() => expect(screen.queryByRole('button', { name: t.meetings.new })).toBeNull());
});
