import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { TeacherChannelsScreen } from '@/student-file/channel/TeacherChannelsScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { push: (mockHref: string) => mockPush(mockHref), back: jest.fn() },
}));

const c = t.studentChannel;

test('«رسائل الطلاب»: my current students with the last message and the unread count; a tap opens the thread', async () => {
  mockApi.onRead(() => [
    {
      student_id: 's1',
      student_name: 'سلمى',
      student_code: 'AB-0201',
      unread: 2,
      last_message: {
        body: 'متى الحلقة؟',
        sender_role: 'guardian',
        created_at: '2026-10-27T10:00:00.000Z',
        deleted: false,
      },
    },
    {
      student_id: 's2',
      student_name: 'يوسف',
      student_code: 'AB-0202',
      unread: 0,
      last_message: null,
    },
  ]);
  await renderWithQuery(<TeacherChannelsScreen />);
  expect(await screen.findByText(`${c.roles.guardian}: متى الحلقة؟`)).toBeTruthy();
  expect(screen.getByLabelText(c.unread.replace('{n}', '2'))).toHaveTextContent('2');
  expect(screen.getByText(c.noMessageYet)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/teachers/me/channels' });
  await fireEvent.press(screen.getByText('سلمى'));
  expect(mockPush).toHaveBeenCalledWith('/teacher/messages/s1');
});

test('no current student: the empty state', async () => {
  mockApi.onRead(() => []);
  await renderWithQuery(<TeacherChannelsScreen />);
  expect(await screen.findByText(c.listEmpty)).toBeTruthy();
});

test('a tab root: no back arrow', async () => {
  mockApi.onRead(() => []);
  await renderWithQuery(<TeacherChannelsScreen />);
  expect(await screen.findByText(c.listEmpty)).toBeTruthy();
  expect(screen.queryByLabelText(t.common.back)).toBeNull();
});

test('a running lesson: its row carries the live pill and its named banner sits on top', async () => {
  const row = (student_id: string, student_name: string) => ({
    ...{ student_id, student_name, student_code: 'AB-0201', unread: 0, last_message: null },
  });
  const running = {
    items: [
      {
        ...{ lesson_id: 'a1111111-1111-4111-8111-111111111111', student_id: 's1', inside: false },
        ...{ started_at: '2026-12-18T14:00:00.000Z', ends_at: '2026-12-18T14:45:00.000Z' },
      },
    ],
    server_now: '2026-12-18T14:10:00.000Z',
  };
  mockApi.onRead(({ path }) =>
    path === '/teachers/me/running-lessons' ? running : [row('s1', 'سلمى'), row('s2', 'يوسف')],
  );
  await renderWithQuery(<TeacherChannelsScreen />);
  expect(await screen.findByText(t.lessonLive.runningWith.replace('{name}', 'سلمى'))).toBeTruthy();
  expect(screen.getAllByText(t.lessonLive.pill)).toHaveLength(1);
});

test('a lesson past its end that she is not inside loses its pill and banner', async () => {
  const row = { student_id: 's1', student_name: 'سلمى', student_code: 'AB-0201', unread: 0 };
  const running = {
    items: [
      {
        ...{ lesson_id: 'a1111111-1111-4111-8111-111111111111', student_id: 's1', inside: false },
        ...{ started_at: '2026-12-18T14:00:00.000Z', ends_at: '2026-12-18T14:45:00.000Z' },
      },
    ],
    server_now: '2026-12-18T14:46:00.000Z',
  };
  mockApi.onRead(({ path }) =>
    path === '/teachers/me/running-lessons' ? running : [{ ...row, last_message: null }],
  );
  await renderWithQuery(<TeacherChannelsScreen />);
  expect(await screen.findByText('سلمى')).toBeTruthy();
  const paths = () => mockApi.reads().map((r) => r.path);
  await waitFor(() => expect(paths()).toContain('/teachers/me/running-lessons'));
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.queryByText(t.lessonLive.pill)).toBeNull();
  expect(screen.queryByTestId('teacher-live-bar')).toBeNull();
});
