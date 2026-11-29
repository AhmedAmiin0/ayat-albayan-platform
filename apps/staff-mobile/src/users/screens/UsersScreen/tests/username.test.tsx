import { screen } from '@testing-library/react-native';
import { t, ltr } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { SARA, usersGet } from '@/users/shared/fixtures';
import { UsersScreen } from '@/users/screens/UsersScreen/UsersScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

// The users list shows a teacher's sign-in username (docs/30 §7).

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));

test('a row shows the username, a row without one shows none', async () => {
  const omar = {
    ...SARA,
    id: 'u3',
    full_name: 'أ. عمر',
    role: 'teacher' as const,
    username: 'ustadh.omar',
  };
  mockApi.onRead(byPath(usersGet({ items: [omar, { ...SARA, username: null }] })));
  await renderWithQuery(<UsersScreen can={() => true} />);
  expect(
    await screen.findByText(`${t.familyAuth.usersColumn}: ${ltr('ustadh.omar')}`),
  ).toBeTruthy();
  expect(screen.getAllByText(new RegExp(`^${t.familyAuth.usersColumn}:`))).toHaveLength(1);
});
