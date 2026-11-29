import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Share } from 'react-native';
import { ApiError, t, ltr } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { CreateUserScreen } from './CreateUserScreen';
import { CANDIDATES, DETAIL, usersGet } from '@/users/shared/fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canDismiss: () => true },
}));

const F = t.users.form;
const V = t.users.validation;
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const submit = async () =>
  fireEvent.press(screen.getByRole('button', { name: t.users.create.submit }));

async function open() {
  mockApi.onRead(byPath(usersGet()));
  await renderWithQuery(<CreateUserScreen />);
  await waitFor(() =>
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/users/role-options' }),
  );
}

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
  mockApi.onWrite(() => ({ user: DETAIL, credential: { kind: 'password', value: 'Gen-7Kp-x1' } }));
});

test('required fields and E.164 are checked before any request', async () => {
  await open();
  await type(F.phone, '0551234');
  await submit();
  expect(screen.getByText(V.name)).toBeTruthy();
  expect(screen.getByText(V.email)).toBeTruthy();
  expect(screen.getByText(t.common.phoneErrors.missing_country_code)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

test('assistant: the exact POST /users body; the generated password is shown once', async () => {
  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
  await open();
  await type(F.fullName, ' سارة أحمد ');
  await type(F.email, ' Sara@AB.co ');
  await type(F.phone, '+966 55 123 4567');
  await submit();
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/users',
      body: {
        email: 'sara@ab.co',
        full_name: 'سارة أحمد',
        role: 'assistant',
        credential: 'generate',
        phone_e164: '+966551234567',
      },
    }),
  );
  expect(await screen.findByText('Gen-7Kp-x1')).toBeTruthy();
  expect(screen.getByText(t.users.result.once)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.mobileUsers.share }));
  expect(share).toHaveBeenCalledWith({ message: 'Gen-7Kp-x1' });
  await fireEvent.press(screen.getByRole('button', { name: t.users.result.close }));
  expect(router.back).toHaveBeenCalled();
});

test('student: a record must be picked; the body carries linked_id and the typed password', async () => {
  mockApi.onWrite(() => ({ user: DETAIL, credential: null }));
  await open();
  await type(F.fullName, 'يوسف علي');
  await type(F.email, 'yousef@ab.co');
  await fireEvent.press(screen.getByRole('radio', { name: t.activity.roles.student }));
  await fireEvent.press(screen.getByRole('radio', { name: t.users.credential.set }));
  await type(t.users.credential.password, 'longenough-1');
  await submit();
  expect(screen.getByText(V.linkRequired)).toBeTruthy();
  await fireEvent.press(await screen.findByRole('button', { name: `يوسف علي ${ltr('AB-0007')}` }));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/users/link-candidates?kind=student',
  });
  await submit();
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/users',
      body: {
        email: 'yousef@ab.co',
        full_name: 'يوسف علي',
        role: 'student',
        credential: 'set',
        password: 'longenough-1',
        linked_id: CANDIDATES[0]?.id,
      },
    }),
  );
  expect(await screen.findByText(t.users.result.setDone)).toBeTruthy();
});

test('new teacher: the Arabic name is required, then new_teacher goes in the body', async () => {
  await open();
  await type(F.fullName, 'هدى');
  await type(F.email, 'huda@ab.co');
  await fireEvent.press(screen.getByRole('radio', { name: t.activity.roles.teacher }));
  await fireEvent.press(screen.getByRole('radio', { name: t.users.link.newTeacher }));
  await fireEvent.press(screen.getByRole('radio', { name: t.users.credential.link }));
  await submit();
  expect(screen.getByText(V.teacherName)).toBeTruthy();
  await type(t.users.newTeacher.nameAr, 'هدى سالم');
  await submit();
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/users',
      body: {
        email: 'huda@ab.co',
        full_name: 'هدى',
        role: 'teacher',
        credential: 'link',
        new_teacher: { display_name_ar: 'هدى سالم', gender: 'female' },
      },
    }),
  );
});

test('an API error code maps to its MSA message', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'email_taken' })));
  await open();
  await type(F.fullName, 'سارة');
  await type(F.email, 'sara@ab.co');
  await submit();
  expect(await screen.findByText(t.users.errors.email_taken)).toBeTruthy();
  expect(screen.queryByTestId('issued-credential')).toBeNull();
});
