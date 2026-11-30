import { screen } from '@testing-library/react-native';
import { detail, failed, inbound } from '@/inbox/shared/thread-fixtures';
import { ThreadScreen } from '@/inbox/screens/ThreadScreen';
import { t, pathKey } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

// Retry and hand-off need messages.manage (admin only), so a salesperson never sees them.
const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966552147730' }),
}));

const SALES_ME = {
  role: 'sales',
  permissions: ['inbox.read', 'inbox.send', 'messages.read', 'self.sales', 'self.sales_academy'],
};

test('a failed send in the sales tree: its status word, but no retry / click-to-chat and no POST', async () => {
  const body = detail([inbound, failed]);
  const rest = (p: string) => (p === '/auth/me' ? SALES_ME : []);
  mockApiFetch.mockImplementation(async (p: string) => (p.startsWith('/threads') ? body : rest(p)));
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), SALES_ME);
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <ThreadScreen />
    </TreeBaseProvider>,
    client,
  );
  await screen.findByText(inbound.body ?? '');
  expect(screen.getByText(t.enums.messageStatus.failed)).toBeTruthy();
  // No sheet to read the rest in, so the reason is never cut and is not a button.
  const why = t.messages.errorLine.replace('{reason}', t.messages.errors['131049']);
  expect(screen.getByText(why).props.numberOfLines).toBeUndefined();
  expect(screen.queryByRole('button', { name: why })).toBeNull();
  expect(screen.queryByRole('button', { name: t.messages.retry })).toBeNull();
  expect(screen.queryByRole('button', { name: t.messages.clickToChat })).toBeNull();
  expect(screen.queryByText(t.messages.handedOff)).toBeNull();
  // The «!» stays a picture: no tap opens the admin's sheet.
  const ticks = screen.getByTestId('ticks-failed');
  expect(ticks.props.accessibilityRole).toBe('image');
  expect(ticks.props.onStartShouldSetResponder).toBeUndefined();
  expect(screen.queryByTestId('failed-sheet')).toBeNull();
  // Only the closed chat's reopen request, never a retry or hand-off.
  expect(mockApiSend.mock.calls.filter((c) => !String(c[1]).endsWith('/reopen'))).toEqual([]);
});
