import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { DETAIL, usersGet } from '@/users/shared/fixtures';
import { UserDetailScreen } from '@/users/screens/UserDetailScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => mockApiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => mockApiSend(...args)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canDismiss: () => true },
  useLocalSearchParams: () => ({ id: 'u1' }),
}));

const A = t.users.actions;
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

async function open(detail = DETAIL) {
  mockApiFetch.mockImplementation(usersGet({ detail }));
  await renderWithQuery(<UserDetailScreen can={() => true} />);
  await screen.findByText(t.users.detail.save);
}

beforeEach(() => {
  mockApiFetch.mockReset();
  mockApiSend.mockReset();
  mockApiSend.mockResolvedValue(DETAIL);
});

test('disable: the step with a reason, then POST /users/:id/disable', async () => {
  await open();
  await press(A.disable);
  expect(mockApiSend).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText(t.users.disable.reason), ' ترك الأكاديمية ');
  await press(t.users.disable.confirm);
  await waitFor(() =>
    expect(mockApiSend).toHaveBeenCalledWith('POST', '/users/u1/disable', {
      reason: 'ترك الأكاديمية',
    }),
  );
  expect(await screen.findByText(t.users.toast.disabled)).toBeTruthy();
});

test('enable: asks first, then POST /users/:id/enable', async () => {
  await open({ ...DETAIL, status: 'disabled' });
  await press(A.enable);
  expect(
    screen.getByText(t.mobileUsers.enableConfirm.replace('{name}', DETAIL.full_name)),
  ).toBeTruthy();
  expect(mockApiSend).not.toHaveBeenCalled();
  await press(t.common.confirm);
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', '/users/u1/enable'));
  expect(await screen.findByText(t.users.toast.enabled)).toBeTruthy();
});

test('sign out everywhere: asks first; cancel sends nothing; confirm POSTs', async () => {
  mockApiSend.mockResolvedValue(undefined);
  await open();
  await press(A.signOut);
  await press(t.common.cancel);
  expect(mockApiSend).not.toHaveBeenCalled();
  await press(A.signOut);
  await press(t.common.confirm);
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('POST', '/users/u1/sign-out'));
  expect(await screen.findByText(t.users.toast.signedOut)).toBeTruthy();
});

test('reset password: a generated one is shown once, with share; closing drops it', async () => {
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  mockApiSend.mockResolvedValue({
    user: DETAIL,
    credential: { kind: 'password', value: 'Tmp-9xQ2-ab' },
  });
  await open();
  await press(A.resetPassword);
  await press(t.users.reset.confirm);
  await waitFor(() =>
    expect(mockApiSend).toHaveBeenCalledWith('POST', '/users/u1/reset-password', {
      credential: 'generate',
    }),
  );
  expect(await screen.findByText(t.users.result.once)).toBeTruthy();
  expect(screen.getByTestId('issued-credential').props.selectable).toBe(true);
  expect(screen.getByText('Tmp-9xQ2-ab')).toBeTruthy();
  await press(t.mobileUsers.share);
  expect(share).toHaveBeenCalledWith({ message: 'Tmp-9xQ2-ab' });
  await press(t.users.result.close);
  expect(screen.queryByText('Tmp-9xQ2-ab')).toBeNull();
  expect(screen.getByRole('button', { name: t.users.detail.save })).toBeTruthy();
});

test('reset password: a typed one is checked, then sent as typed', async () => {
  mockApiSend.mockResolvedValue({ user: DETAIL, credential: null });
  await open();
  await press(A.resetPassword);
  await fireEvent.press(screen.getByRole('radio', { name: t.users.credential.set }));
  await press(t.users.reset.confirm);
  expect(screen.getByText(t.users.validation.passwordBlank)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(t.users.credential.password), 'longenough-1');
  await press(t.users.reset.confirm);
  await waitFor(() =>
    expect(mockApiSend).toHaveBeenCalledWith('POST', '/users/u1/reset-password', {
      credential: 'set',
      password: 'longenough-1',
    }),
  );
  expect(await screen.findByText(t.users.result.setDone)).toBeTruthy();
});
