import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t, ltr } from '@ab/mobile-kit';
import { settings } from '@/ops/shared/fixtures';
import { labelOf } from '@/ops/values/lib/value-text';
import { mockCall } from '@ab/testing/mock-call';
import { HORIZON, openRow, serveValues } from './sheet.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
}));

beforeEach(() => {
  jest.clearAllMocks();
  serveValues(mockApi);
});

/**
 * No ancestor groups the element into one accessible control (a screen reader reaches it alone).
 */
const reachableAlone = (el: ReturnType<typeof screen.getByTestId>) => {
  for (let node = el.parent; node; node = node.parent) {
    if (typeof node.type === 'string' && node.props.accessible === true) return false;
  }
  return true;
};

test('D4: the scrim is a hidden sibling; the editor and «احفظ» are reached on their own', async () => {
  const sheet = await openRow(HORIZON);
  expect(sheet.props.accessibilityViewIsModal).toBe(true);
  const scrim = screen.getByTestId('value-sheet-scrim', { includeHiddenElements: true });
  expect(scrim.props.accessible).toBe(false);
  expect(scrim.props.importantForAccessibility).toBe('no');
  expect(within(sheet).queryByTestId('value-sheet-scrim')).toBeNull();
  expect(reachableAlone(within(sheet).getByLabelText(HORIZON))).toBe(true);
  expect(reachableAlone(within(sheet).getByRole('button', { name: t.config.custom.save }))).toBe(
    true,
  );
  // A tap on the scrim with an edit asks first.
  await fireEvent.changeText(within(sheet).getByLabelText(HORIZON), '9');
  await fireEvent.press(scrim);
  expect(screen.getByText(t.mobileValues.unsavedClose)).toBeTruthy();
});

test('docs/07 «الأزرار» (forms, supersedes D18): «احفظ» then «إلغاء» in one ButtonRow', async () => {
  const sheet = await openRow(HORIZON);
  const cells = within(sheet).getAllByTestId('button-row-cell');
  expect(cells.map((cell) => within(cell).queryByText(t.config.custom.save) !== null)).toEqual([
    true,
    false,
  ]);
  expect(cells.map((cell) => within(cell).queryByText(t.config.custom.cancel) !== null)).toEqual([
    false,
    true,
  ]);
});

test('D20: «أعد القيمة الافتراضية» puts the default in the draft; «احفظ» saves it', async () => {
  const sheet = await openRow(HORIZON);
  await fireEvent.press(within(sheet).getByRole('button', { name: t.settingsValues.resetDefault }));
  expect(within(sheet).getByLabelText(HORIZON).props.value).toBe('5');
  expect(mockApi.writes()).toHaveLength(0);
  await fireEvent.press(within(sheet).getByRole('button', { name: t.config.custom.save }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PATCH',
      path: '/settings',
      body: { bookingHorizonWeeks: 5 },
    }),
  );
});

test('D20: «للمطوّر» is closed, and opens to the key', async () => {
  const sheet = await openRow(HORIZON);
  const dev = within(sheet).getByRole('button', { name: t.settingsValues.sheet.dev });
  expect(dev.props.accessibilityState).toEqual({ expanded: false });
  expect(within(sheet).queryByText(ltr('booking_horizon_weeks'))).toBeNull();
  await fireEvent.press(dev);
  expect(within(sheet).getByText(ltr('booking_horizon_weeks'))).toBeTruthy();
});

test('D20: a confirmed switch says what it does, with its tag', async () => {
  const label = labelOf('teachers_always_available');
  const sheet = await openRow(label, 'schedule');
  expect(within(sheet).getByText(t.settingsValues.tags.confirm)).toBeTruthy();
  const m = t.mobileAdmin.settings;
  await fireEvent.press(
    within(sheet).getByRole('radio', { name: settings.teachers_always_available ? m.off : m.on }),
  );
  await fireEvent.press(within(sheet).getByRole('button', { name: t.config.custom.save }));
  expect(within(sheet).getByText(t.mobileValues.plainConfirm)).toBeTruthy();
  // The impact sentence is in the question too (it is also the sheet's description).
  expect(within(sheet).getAllByText(t.settings.hints.teachersAlwaysAvailable)).toHaveLength(2);
});
