import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { mockClipboard } from '@/test/native-mocks';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { DETAIL, usersGet } from '@/users/shared/fixtures';
import { CreateUserScreen } from './CreateUserScreen';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canDismiss: () => true },
}));

const SECRET = 'Gen-7Kp-x1';
const R = t.users.result;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const LEVELS = ['log', 'info', 'warn', 'error', 'debug'] as const;

async function created() {
  mockApi.onRead(byPath(usersGet()));
  mockApi.onWrite(() => ({ user: DETAIL, credential: { kind: 'password', value: SECRET } }));
  const client = createTestQueryClient();
  await renderWithQuery(<CreateUserScreen />, client);
  const F = t.users.form;
  await fireEvent.changeText(screen.getByLabelText(F.fullName), 'سارة أحمد');
  await fireEvent.changeText(screen.getByLabelText(F.email), 'sara@ab.co');
  await press(t.users.create.submit);
  expect(await screen.findByText(SECRET)).toBeTruthy();
  return client;
}

afterEach(() => jest.restoreAllMocks());

test('the password is in no query cache and no log, copied or not', async () => {
  const quiet = () => undefined;
  const spies = LEVELS.map((level) => jest.spyOn(console, level).mockImplementation(quiet));
  mockClipboard();
  const client = await created();
  await press(R.copy);
  expect(await screen.findByText(R.copied)).toBeTruthy();
  const cached = client
    .getQueryCache()
    .getAll()
    .map((q) => q.state.data);
  expect(JSON.stringify(cached)).not.toContain(SECRET);
  expect(JSON.stringify(spies.flatMap((spy) => spy.mock.calls))).not.toContain(SECRET);
});

test('after close no cache of the app holds it', async () => {
  mockClipboard();
  const client = await created();
  await press(R.close);
  await screen.unmount();
  const held = () =>
    [...client.getMutationCache().getAll(), ...client.getQueryCache().getAll()].map(
      (entry) => entry.state.data,
    );
  await waitFor(() => expect(JSON.stringify(held())).not.toContain(SECRET));
});
