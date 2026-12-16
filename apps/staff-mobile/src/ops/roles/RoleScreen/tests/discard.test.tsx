import { fireEvent, screen, within } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { RoleScreen } from '@/ops/roles/RoleScreen';
import { aRole } from '@/ops/roles/testing/role.builder';
import { mockApi, mockNavigation, ROLE_ID } from './role-screen.testing';

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ id: jest.requireActual('./role-screen.testing').ROLE_ID }),
  useNavigation: () => jest.requireActual('./role-screen.testing').mockNavigation,
}));

const P = t.permissions.page;
const M = t.permissions.mobile;
const items = t.permissions.items;
const custom = aRole().id(ROLE_ID).named('مشرف').grants(['leads.read']).build();
const BACK = { type: 'GO_BACK' };
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const button = (text: string): AlertButton | undefined =>
  alert.mock.lastCall?.[2]?.find((b) => b.text === text);

beforeEach(() => {
  mockApi.reset();
  alert.mockClear();
  mockNavigation.dispatch.mockClear();
  mockApi.answer('GET', '/roles', [custom]);
});

const editOne = async () => {
  await renderWithQuery(<RoleScreen />);
  await fireEvent.press(await screen.findByRole('checkbox', { name: items['leads.write'] }));
};

test('Save and «unsaved» sit in the bar under the list, not at its end', async () => {
  await editOne();
  const bar = within(screen.getByTestId('role-save-bar'));
  expect(bar.getByRole('button', { name: P.save })).toBeTruthy();
  expect(bar.getByText(M.unsaved)).toBeTruthy();
});

test('nothing changed: back leaves at once', async () => {
  await renderWithQuery(<RoleScreen />);
  await screen.findByRole('checkbox', { name: items['leads.write'] });
  expect(mockNavigation.leave(BACK)).toBe(false);
  expect(alert).not.toHaveBeenCalled();
});

test('a change: back asks first; «keep editing» stays with the draft', async () => {
  await editOne();
  expect(mockNavigation.leave(BACK)).toBe(true);
  expect(alert.mock.lastCall?.slice(0, 2)).toEqual([M.discard.title, M.discard.body]);
  expect(button(M.discard.keep)?.style).toBe('cancel');
  expect(mockNavigation.dispatch).not.toHaveBeenCalled();
  expect(screen.getByText(M.unsaved)).toBeTruthy();
});

test('a change: «discard» goes on with the same back', async () => {
  await editOne();
  mockNavigation.leave(BACK);
  button(M.discard.yes)?.onPress?.();
  expect(mockNavigation.dispatch).toHaveBeenCalledWith(BACK);
  expect(mockApi.writes()).toEqual([]);
});
