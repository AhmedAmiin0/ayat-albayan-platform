import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { readable, SHOWN } from '@/inbox/screens/privacy.helpers';
import { detail, inbound, NOW, thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen/ThreadScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => false, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730', ref: mockRef }),
}));
// docs/71 §2: a teacher's chats are keyed by an opaque ref where the number used to be.
const mockRef = `t_${'Q'.repeat(43)}`;

const family = {
  ...thread,
  guardian_id: uid('g1'),
  lead_id: null,
  lead_status: null,
  lead_source: null,
};

function render(teacher: boolean, name: string | null) {
  const key = teacher ? { phone_e164: mockRef } : {};
  const body = detail([inbound], { thread: { ...family, ...key, display_name: name } });
  mockApi.onRead(async ({ path: p }) => (p.startsWith('/threads') ? body : { open: true }));
  const mode = teacher
    ? ({ kind: 'teacher', teacherId: 't-abrar' } as const)
    : ({ kind: 'admin' } as const);
  return renderWithQuery(
    <ThreadModeProvider value={mode}>
      <ThreadScreen />
    </ThreadModeProvider>,
  );
}

beforeEach(() => {
  fakeNow(NOW);
  mockApi.reset('read');
});

test('teacher: header, bubbles and composer of a named thread have no digits of the number', async () => {
  await render(true, 'أم يوسف');
  await screen.findAllByText(t.inbox.kind.guardian);
  expect(screen.getByText('أم يوسف')).toBeTruthy();
  for (const s of SHOWN) expect(readable()).not.toContain(s);
});

test('teacher: an unnamed thread is titled by who it is, never by its ref', async () => {
  await render(true, null);
  await screen.findAllByText(t.inbox.kind.guardian);
  for (const s of [...SHOWN, mockRef, 'Q'.repeat(8)]) expect(readable()).not.toContain(s);
});

test('admin: an unnamed thread still shows the number as its title', async () => {
  await render(false, null);
  await screen.findAllByText(t.inbox.kind.guardian);
  expect(readable()).toContain('+966 55 214 7730');
});
