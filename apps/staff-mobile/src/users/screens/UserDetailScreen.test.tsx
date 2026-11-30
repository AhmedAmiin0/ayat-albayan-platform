import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ApiError, t, ltr } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { DETAIL, usersGet, YOUSEF } from '@/users/shared/fixtures';
import { UserDetailScreen } from './UserDetailScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canDismiss: () => true },
  useLocalSearchParams: () => ({ id: 'u1' }),
}));

const all = () => true;
const readOnly = (p: string) => p !== 'users.write';
const F = t.users.form;

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
  jest.mocked(router.back).mockReset();
});

test('summary and fields: status, linked record, last sign-in, LTR identity', async () => {
  mockApi.onRead(
    byPath(
      usersGet({
        detail: { ...DETAIL, ...YOUSEF, locale: 'ar', tz: 'Asia/Riyadh', disabled_reason: 'ترك' },
      }),
    ),
  );
  await renderWithQuery(<UserDetailScreen can={all} />);
  expect(
    await screen.findByText(`${t.users.kinds.student}: يوسف علي ${ltr('AB-0007')}`),
  ).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/users/u1' });
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/users/role-options' });
  expect(screen.getByText(t.users.detail.disabledReason.replace('{reason}', 'ترك'))).toBeTruthy();
  expect(screen.getByText(t.users.never)).toBeTruthy();
  expect(screen.getByText(F.roleLocked)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.users.actions.enable })).toBeTruthy();
});

test('without users.write: read-only fields and no save or account actions', async () => {
  mockApi.onRead(byPath(usersGet()));
  await renderWithQuery(<UserDetailScreen can={readOnly} />);
  expect(await screen.findByText(t.users.detail.readOnly)).toBeTruthy();
  expect(screen.getByLabelText(F.email).props.editable).toBe(false);
  for (const name of [
    t.users.detail.save,
    t.users.actions.disable,
    t.users.actions.resetPassword,
    t.users.actions.signOut,
    t.users.actions.delete,
  ]) {
    expect(screen.queryByRole('button', { name })).toBeNull();
  }
});

test('edit: E.164 and email are checked before any request', async () => {
  mockApi.onRead(byPath(usersGet()));
  await renderWithQuery(<UserDetailScreen can={all} />);
  await fireEvent.changeText(await screen.findByLabelText(F.email), 'nope');
  await fireEvent.changeText(screen.getByLabelText(F.phone), '12');
  await fireEvent.press(screen.getByRole('button', { name: t.users.detail.save }));
  expect(screen.getByText(t.users.validation.email)).toBeTruthy();
  expect(screen.getByText(t.common.phoneErrors.missing_country_code)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

test('edit: PATCH /users/:id with only what changed, the phone normalised, the custom role', async () => {
  mockApi.onRead(byPath(usersGet()));
  mockApi.onWrite(() => DETAIL);
  await renderWithQuery(<UserDetailScreen can={all} />);
  await fireEvent.changeText(await screen.findByLabelText(F.fullName), ' سارة محمد ');
  await fireEvent.changeText(screen.getByLabelText(F.phone), '+20 100 123 4567');
  await fireEvent.press(screen.getByRole('radio', { name: 'محاسب' }));
  await fireEvent.press(screen.getByRole('button', { name: t.users.detail.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/users/u1',
      body: { full_name: 'سارة محمد', phone_e164: '+201001234567', role_id: 'c-acc' },
    }),
  );
  expect(await screen.findByText(t.users.toast.saved)).toBeTruthy();
});

test('edit: a role the actor cannot grant is not choosable; nothing changed goes back without a request', async () => {
  mockApi.onRead(byPath(usersGet()));
  await renderWithQuery(<UserDetailScreen can={all} />);
  const secret = await screen.findByRole('radio', {
    name: t.users.form.notAssignable.replace('{name}', 'سري'),
  });
  expect(secret.props.accessibilityState.disabled).toBe(true);
  expect(
    screen.getByRole('radio', { name: t.activity.roles.admin }).props.accessibilityState.disabled,
  ).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: t.users.detail.save }));
  expect(mockApi.writes()).toHaveLength(0);
  expect(router.back).toHaveBeenCalled();
});

test('edit: the API error code shows its MSA message', async () => {
  mockApi.onRead(byPath(usersGet()));
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'email_taken' })));
  await renderWithQuery(<UserDetailScreen can={all} />);
  await fireEvent.changeText(await screen.findByLabelText(F.email), 'other@ab.co');
  await fireEvent.press(screen.getByRole('button', { name: t.users.detail.save }));
  expect(await screen.findByText(t.users.errors.email_taken)).toBeTruthy();
});

test('a user that does not exist says so', async () => {
  mockApi.onRead(async ({ path }) => {
    if (path === '/users/u1') throw new ApiError(404, { code: 'user_not_found' });
    return [];
  });
  await renderWithQuery(<UserDetailScreen can={all} />);
  expect(await screen.findByText(t.common.notFound)).toBeTruthy();
});
