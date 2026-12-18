import { currentServerNow } from '@ab/client-core';
import type { ThreadPeople } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { detail, failed, inbound, message, NOW, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: {
    back: jest.fn(),
    canDismiss: () => false,
    replace: (h: string) => mockReplace(h),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({ ref: mockRef }),
}));
const mockRef = `t_${'r'.repeat(43)}`;

const ABRAR = uid('abrar');
// The 24 h window is read off the clock, so «he wrote a moment ago» must be relative to now.
const justNow = new Date(currentServerNow().getTime() - 5 * 60_000).toISOString();
const guardianThread = {
  ...thread,
  phone_e164: mockRef,
  guardian_id: uid('g1'),
  lead_id: null,
  lead_status: null,
  session_open: true,
  last_inbound_at: justNow,
};
// Teacher mode: the guardian's students she teaches, with no money (subscription null).
const people: ThreadPeople = {
  guardian: { id: uid('g1'), name: 'أم يوسف' },
  lead: null,
  students: [
    {
      id: uid('s1'),
      code: 'AB-0182',
      name: 'يوسف أحمد',
      teacher_name: 'أبرار',
      status: 'active',
      subscription: null,
    },
  ],
};
const byAbrar = {
  ...message({ id: uid('m9'), body: 'الحلقة الساعة 5', status: 'delivered' }),
  sent_by_teacher_name: 'أبرار',
};

function render() {
  return renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: ABRAR }}>
      <ThreadScreen />
    </ThreadModeProvider>,
  );
}

// Only Date is faked: the fixtures' last inbound message is NOW - 1 h, so the 24 h session window
// stays open whatever day the suite runs (it failed in CI once the real clock passed it).
beforeEach(() => {
  fakeNow(NOW);
  mockApi.reset('read');
  mockReplace.mockReset();
});

test('a guardian’s chat: messages, «بعتها», the composer; no subscription panel, no admin actions', async () => {
  const body = detail([inbound, byAbrar, failed], { thread: guardianThread, people });
  const paths: string[] = [];
  mockApi.onRead(async ({ path: p }) => {
    paths.push(p);
    return p.startsWith('/threads') ? body : { open: true };
  });
  await render();
  expect(await screen.findByText('الحلقة الساعة 5')).toBeTruthy();
  // The route's ref is the chat's key (docs/71 §2).
  expect(paths.some((p) => p.startsWith(`/threads/${mockRef}`))).toBe(true);
  expect(screen.getByText(t.inbox.sentBy.replace('{name}', 'أبرار'))).toBeTruthy();
  expect(screen.getByLabelText(t.crm.inbox.composer.placeholder)).toBeTruthy();
  expect(screen.queryByText(t.inbox.subscription.badge.none)).toBeNull();
  // Retry and manual send stay the admin's.
  expect(screen.getByText(t.enums.messageStatus.failed)).toBeTruthy();
  expect(
    screen.getByText(t.messages.errorLine.replace('{reason}', t.messages.errors['131049'])),
  ).toBeTruthy();
  expect(screen.queryByText(t.messages.retry)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  expect(mockReplace).toHaveBeenCalledWith('/teacher/chats');
});

test('her own chat with the academy is read-only: the note, no composer', async () => {
  const own = { ...thread, teacher_id: ABRAR, lead_id: null, lead_status: null };
  mockApi.onRead(async ({ path: p }) =>
    p.startsWith('/threads') ? detail([inbound], { thread: own }) : { open: true },
  );
  await render();
  expect(await screen.findByText(t.inbox.ownThreadReadOnly)).toBeTruthy();
  expect(screen.queryByLabelText(t.crm.inbox.composer.placeholder)).toBeNull();
  expect(screen.queryByText(t.inbox.composer.sendTemplate)).toBeNull();
});

afterEach(() => jest.useRealTimers());
