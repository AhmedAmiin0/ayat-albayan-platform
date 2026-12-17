import type { ChannelCard } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { router } from 'expo-router';
import { TeacherChannelScreen } from '@/student-file/channel/TeacherChannelScreen';

const mockOpenRoom = jest.fn();
const mockApi = mockCall();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: STUDENT }),
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/classroom', () => ({
  openRoom: (...args: unknown[]) => mockOpenRoom(...args),
  useRoomsInApp: () => true,
}));

const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const REQ = 'c1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T14:10:00.000Z';
const request: ChannelCard = {
  ...{ type: 'reschedule_request', request_id: REQ, lesson_id: LESSON },
  proposed_starts_at: '2026-12-20T15:00:00.000Z',
};
const resource: ChannelCard = {
  ...{ type: 'lesson_resource', resource_id: REQ, lesson_id: LESSON, kind: 'file' },
};
const page = {
  ...{ student_name: 'سلمى', has_more: false, read_only: false, open: true },
  ...{ closed_reason: null, channel_id: '', participants: [], my_last_read_at: null },
  messages: [
    {
      ...{
        id: 'k1',
        client_id: null,
        kind: 'card',
        card: request,
        body: '',
        sender_role: 'system',
      },
      ...{ sender_name: '', created_at: '2026-12-17T10:00:00.000Z', edited: false },
      ...{ deleted: false, reply_to: null, attachment: null, mine: false, read_by_all: false },
    },
    {
      ...{
        id: 'k2',
        client_id: null,
        kind: 'card',
        card: resource,
        body: '',
        sender_role: 'system',
      },
      ...{ sender_name: '', created_at: '2026-12-17T10:01:00.000Z', edited: false },
      ...{ deleted: false, reply_to: null, attachment: null, mine: false, read_by_all: false },
    },
  ],
};
const running = {
  running: {
    ...{ lesson_id: LESSON, started_at: NOW, inside: false },
    ends_at: '2026-12-18T14:55:00.000Z',
  },
  server_now: NOW,
};
const read = (path: string): unknown => {
  if (path.endsWith('/running-lesson')) return running;
  if (path.endsWith('/lesson-window')) return { next: null, server_now: NOW };
  return path.endsWith('/presence') ? { enabled: false, peers: [] } : page;
};

beforeEach(() => {
  mockApi.reset();
  mockOpenRoom.mockReset();
  mockApi.onRead(async ({ path }) => read(path));
});

test('the live lesson is pinned; «join» opens its room with this student’s chat', async () => {
  mockOpenRoom.mockResolvedValue(undefined);
  await renderWithQuery(<TeacherChannelScreen />, freshQueryClient());
  await fireEvent.press(await screen.findByText(t.lessonLive.join));
  expect(mockOpenRoom).toHaveBeenCalledWith({ kind: 'lesson', id: LESSON }, true, {
    studentId: STUDENT,
  });
});

test('a join refused outside the window says why', async () => {
  mockOpenRoom.mockRejectedValue(new ApiError(403, { code: 'outside_lesson_window' }));
  await renderWithQuery(<TeacherChannelScreen />, freshQueryClient());
  await fireEvent.press(await screen.findByText(t.lessonLive.join));
  expect(await screen.findByText(t.lessonLive.outsideWindow)).toBeOnTheScreen();
});

test('accept answers the family request on her own route', async () => {
  mockApi.onWrite(async () => ({ id: LESSON }));
  await renderWithQuery(<TeacherChannelScreen />, freshQueryClient());
  await fireEvent.press(await screen.findByText(t.studentChannel.cards.accept));
  await fireEvent.press(screen.getByText(t.studentChannel.cards.accept));
  expect(mockApi.writes()).toContainEqual(
    expect.objectContaining({ method: 'POST', path: `/teachers/me/requests/${REQ}/accept` }),
  );
});

test('a lesson resource card opens the student file, where the lesson materials are', async () => {
  await renderWithQuery(<TeacherChannelScreen />, freshQueryClient());
  await fireEvent.press(await screen.findByText(t.studentChannel.cards.open));
  expect(router.push).toHaveBeenCalledWith(`/teacher/students/${STUDENT}`);
});
