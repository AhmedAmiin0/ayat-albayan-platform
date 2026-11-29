import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ApiError, t } from '@ab/mobile-kit';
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

test('delete: confirm, DELETE /users/:id, then back to the list', async () => {
  mockApiSend.mockResolvedValue(undefined);
  await open();
  await press(A.delete);
  expect(screen.getByText(t.users.delete.body.replace('{name}', DETAIL.full_name))).toBeTruthy();
  await press(t.users.delete.confirm);
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledWith('DELETE', '/users/u1'));
  expect(router.back).toHaveBeenCalled();
});

test('delete with history: the tables are listed, delete is gone, «تعطيل بدلًا من الحذف» disables', async () => {
  const references = [{ table: 'payments', column: 'recorded_by', count: 3 }];
  mockApiSend.mockRejectedValueOnce(new ApiError(409, { code: 'users_has_history', references }));
  await open();
  await press(A.delete);
  await press(t.users.delete.confirm);
  expect(await screen.findByText(t.users.delete.blocked)).toBeTruthy();
  expect(screen.getByText(t.users.tables.payments)).toBeTruthy();
  expect(screen.getByText('3')).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.users.delete.confirm })).toBeNull();
  await press(t.users.delete.disableInstead);
  await waitFor(() =>
    expect(mockApiSend).toHaveBeenLastCalledWith('POST', '/users/u1/disable', {}),
  );
});

test('an action refused by the API shows the mapped message', async () => {
  mockApiSend.mockRejectedValue(new ApiError(409, { code: 'cannot_disable_self' }));
  await open();
  await press(A.disable);
  await press(t.users.disable.confirm);
  expect(await screen.findByText(t.users.errors.cannot_disable_self)).toBeTruthy();
});
