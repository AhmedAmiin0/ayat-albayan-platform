import { fireEvent, screen } from '@testing-library/react-native';
import { setLocale, t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { FamilySignInScreen } from '@/sign-in/FamilySignInScreen/FamilySignInScreen';
import { mockCall } from '@ab/testing/mock-call';

// Signed out, a phone in one language can switch to the other without signing in first.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/i18n/locale-switch', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/i18n/locale-switch'),
  setLocale: jest.fn(async () => 'reloading'),
}));

const show = async () => {
  mockApi.onRead(() => ({ available: true, staff: false }));
  await renderWithQuery(<FamilySignInScreen />, freshQueryClient());
  await screen.findByLabelText(t.familyAuth.phone);
};

beforeEach(() => jest.clearAllMocks());

test('the other language by its own name; one confirm, then the switch', async () => {
  await show();
  expect(screen.queryByRole('header', { name: t.language.label })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.language.en }));
  expect(screen.getByText(t.language.restart)).toBeTruthy();
  expect(setLocale).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: t.common.confirm }));
  expect(setLocale).toHaveBeenCalledWith('en');
});

test('إلغاء keeps the language and the sign-in as it was', async () => {
  await show();
  await fireEvent.press(screen.getByRole('button', { name: t.language.en }));
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(screen.queryByText(t.language.restart)).toBeNull();
  expect(setLocale).not.toHaveBeenCalled();
  expect(screen.getByLabelText(t.familyAuth.phone)).toBeTruthy();
});
