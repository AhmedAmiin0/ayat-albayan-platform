import { screen } from '@testing-library/react-native';
import { apiFetch } from '@ab/mobile-kit';
import { profileFixture } from '@/test/account';
import { renderWithQuery } from '@/test/query';
import { AccountScreen } from '@/account/screens/AccountScreen/AccountScreen';

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: jest.fn(),
  apiSend: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: jest.fn(() => false), replace: jest.fn() },
}));

test('the account screen ends with the version row: version, build, update, selectable', async () => {
  jest.mocked(apiFetch).mockResolvedValue(profileFixture);
  await renderWithQuery(<AccountScreen home="/more" />);
  const row = await screen.findByTestId('build-info');
  expect(row.props.selectable).toBe(true);
  expect(String(row.props.children)).toMatch(/الإصدار.*\n.*رقم البناء.*\n.*التحديث.*النسخة الأصلية/);
});

test('no version row while the profile has not loaded', async () => {
  jest.mocked(apiFetch).mockReturnValue(new Promise(() => undefined));
  await renderWithQuery(<AccountScreen home="/more" />);
  expect(screen.queryByTestId('build-info')).toBeNull();
});
