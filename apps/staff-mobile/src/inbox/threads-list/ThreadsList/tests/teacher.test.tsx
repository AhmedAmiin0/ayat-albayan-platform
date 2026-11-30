import type { ThreadView } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList/ThreadsList';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.answer('GET', '/chat-lists', []);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (h: string) => mockPush(h) } }));

// What the API answers a teacher (teacher mode): her student's guardian, lead fields nulled.
const guardian: ThreadView = {
  ...thread,
  display_name: 'أم يوسف',
  guardian_id: uid('g1'),
  guardian_name: 'أم يوسف',
  lead_id: null,
  lead_name: null,
  lead_status: null,
  lead_source: null,
  unread_count: 2,
};

function renderAs(teacher: boolean) {
  const mode = teacher
    ? ({ kind: 'teacher', teacherId: 't-abrar' } as const)
    : ({ kind: 'admin' } as const);
  return renderWithQuery(
    <ThreadModeProvider value={mode}>
      <ThreadsList />
    </ThreadModeProvider>,
  );
}

beforeEach(() => {
  mockPush.mockReset();
  mockApi.onRead(() => ({ items: [guardian], total: 1, page: 1, pageSize: 25 }));
});

test('teacher mode: her threads with their unread count, no tags, rows open /teacher/chats', async () => {
  await renderAs(true);
  await fireEvent.press(await screen.findByText('أم يوسف'));
  expect(mockPush).toHaveBeenCalledWith('/teacher/chats/%2B966552147730');
  expect(screen.queryByText(t.inbox.kind.guardian)).toBeNull();
  expect(screen.getByLabelText(t.inbox.unread.two)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({ method: 'GET', path: '/threads?page=1&pageSize=25' }),
  );
});

test('admin mode: no tags either (owner 2026-11-06), the admin thread route', async () => {
  await renderAs(false);
  await fireEvent.press(await screen.findByText('أم يوسف'));
  expect(mockPush).toHaveBeenCalledWith('/inbox/thread/%2B966552147730');
  expect(screen.queryByText(t.inbox.kind.guardian)).toBeNull();
});
