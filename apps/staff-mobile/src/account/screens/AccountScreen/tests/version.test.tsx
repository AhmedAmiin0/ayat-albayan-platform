import { screen } from '@testing-library/react-native';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { profileFixture } from '@/test/account';
import { renderWithQuery } from '@/test/query';
import { AccountScreen } from '@/account/screens/AccountScreen/AccountScreen';

const mockApiFetch = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => mockApiFetch(path)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
}));

test('the account screen ends with the version row: version, update, selectable', async () => {
  mockApiFetch.mockResolvedValue(profileFixture);
  await renderWithQuery(<AccountScreen home="/more" />);
  const row = await screen.findByTestId('build-info');
  expect(row.props.selectable).toBe(true);
  expect(String(row.props.children)).toMatch(/الإصدار.*\n.*التحديث.*النسخة الأصلية/);
});

test('no version row while the profile has not loaded', async () => {
  mockApiFetch.mockReturnValue(new Promise(() => undefined));
  await renderWithQuery(<AccountScreen home="/more" />);
  expect(screen.queryByTestId('build-info')).toBeNull();
});
