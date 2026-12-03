import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { profileFixture, savedProfile } from '@/test/account';
import { renderWithQuery } from '@/test/query';
import { AccountScreen } from '@/account/screens/AccountScreen/AccountScreen';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => mockApiFetch(path)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: jest.fn(() => true) } }));

const send = mockApiSend;
const nameInput = () => screen.getByLabelText(t.account.name.label);
const refused = (path: string, message: string) =>
  new ApiError(400, { code: 'validation_failed', issues: [{ path, message }] });

async function saveName(name: string) {
  await fireEvent.changeText(nameInput(), name);
  await fireEvent.press(
    screen.getByRole('button', { name: `${t.account.save} — ${t.account.name.title}` }),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(async () => {
  jest.clearAllMocks();
  mockApiFetch.mockResolvedValue(profileFixture);
  await renderWithQuery(<AccountScreen home="/more" />);
  await screen.findByLabelText(t.account.name.label);
});

test('a server issue on the name shows under the name field', async () => {
  send.mockRejectedValueOnce(refused('full_name', 'name_too_long'));
  await saveName('Huda S.');
  expect(screen.getByText(t.account.errors.name_too_long)).toBeTruthy();
  expect(nameInput().props.accessibilityHint).toBe(t.account.errors.name_too_long);
});

test('a server issue no field shows stays on the form line and the form still sends', async () => {
  send.mockRejectedValueOnce(refused('nickname', 'x'));
  await saveName('Huda S.');
  expect(screen.getByRole('alert')).toHaveTextContent(t.common.invalidValue);
  send.mockResolvedValueOnce(savedProfile({ full_name: 'Huda Sa.' }));
  await saveName('Huda Sa.');
  expect(send).toHaveBeenCalledTimes(2);
  expect(send).toHaveBeenLastCalledWith('PATCH', '/me/profile', { full_name: 'Huda Sa.' });
  expect(await screen.findByText(t.account.toast.name)).toBeTruthy();
});
