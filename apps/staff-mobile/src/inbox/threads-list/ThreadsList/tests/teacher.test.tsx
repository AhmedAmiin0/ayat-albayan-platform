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

// A teacher's chats are keyed by an opaque ref where the number used to be (docs/71 §2).
const REF = `t_${'p'.repeat(43)}`;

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
  const items = [{ ...guardian, phone_e164: REF }];
  mockApi.onRead(() => ({ items, total: 1, page: 1, pageSize: 25 }));
  await renderAs(true);
  await fireEvent.press(await screen.findByText('أم يوسف'));
  expect(mockPush).toHaveBeenCalledWith(`/teacher/chats/${REF}`);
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

test('teacher mode: search by name or message text, never by number', async () => {
  await renderAs(true);
  await screen.findByText('أم يوسف');
  expect(screen.getByLabelText(t.inbox.searchPlaceholderTeacher)).toBeTruthy();
  expect(screen.queryByLabelText(t.inbox.searchPlaceholder)).toBeNull();
});

test('admin mode keeps the number search', async () => {
  await renderAs(false);
  await screen.findByText('أم يوسف');
  expect(screen.getByLabelText(t.inbox.searchPlaceholder)).toBeTruthy();
});
