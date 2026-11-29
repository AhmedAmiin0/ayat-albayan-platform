import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { CreateAccountButton } from './CreateAccountButton';
import { CANDIDATES, usersGet } from '@/users/shared/fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const mockHeld = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/auth/use-permissions', () => ({
  usePermissions: () => (p: string) => mockHeld(p),
}));

const free = { id: CANDIDATES[0]?.id ?? '', name: 'يوسف علي', code: 'AB-0007' };

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(byPath(usersGet()));
  mockHeld.mockReturnValue(true);
});

test('a student without a login: «إنشاء حساب» opens the form with the record fixed', async () => {
  await renderWithQuery(<CreateAccountButton student={free} />);
  await fireEvent.press(await screen.findByRole('button', { name: t.users.account.create }));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/users/link-candidates?kind=student&q=AB-0007',
  });
  expect(await screen.findByText(t.users.link.chosen)).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.users.link.change })).toBeNull();
  expect(screen.getByLabelText(t.users.form.fullName).props.value).toBe('يوسف علي');
});

test('a student who already has a login, or no users.write: no button', async () => {
  await renderWithQuery(<CreateAccountButton student={{ ...free, id: 'has-login' }} />);
  await waitFor(() => expect(mockApi.reads()).not.toHaveLength(0));
  expect(screen.queryByRole('button', { name: t.users.account.create })).toBeNull();
  mockHeld.mockReturnValue(false);
  mockApi.clear('read');
  await renderWithQuery(<CreateAccountButton student={free} />);
  expect(screen.queryByRole('button', { name: t.users.account.create })).toBeNull();
  expect(mockApi.reads()).toHaveLength(0);
});
