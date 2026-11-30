import en from '@ab/shared/i18n/en.json';
import type { ThreadView } from '@ab/shared';
import { screen } from '@testing-library/react-native';
import { renderWithQuery } from '@/test/query';
import { readable, SHOWN } from '@/inbox/screens/privacy.helpers';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList/ThreadsList';
import { thread, uid } from '@/inbox/shared/thread-fixtures';
import { mockCall } from '@ab/testing/mock-call';

// An English run: the native flag is LTR (jest.setup reports RTL, the Arabic default).
jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const family: ThreadView = {
  ...thread,
  guardian_id: uid('g1'),
  lead_id: null,
  lead_status: null,
  lead_source: null,
};

test('an LTR teacher run: named and unnamed threads never show the number', async () => {
  const unnamed: ThreadView = { ...family, phone_e164: '+966552147731', display_name: null };
  mockApi.onRead(() => ({
    items: [{ ...family, display_name: 'Umm Yusuf' }, unnamed],
    total: 2,
    page: 1,
    pageSize: 25,
  }));
  await renderWithQuery(
    <ThreadModeProvider value={{ kind: 'teacher', teacherId: 't-1' }}>
      <ThreadsList />
    </ThreadModeProvider>,
  );
  await screen.findByText('Umm Yusuf');
  expect(screen.getByText(en.inbox.kind.guardian)).toBeTruthy();
  for (const s of [...SHOWN, '7731']) expect(readable()).not.toContain(s);
});
