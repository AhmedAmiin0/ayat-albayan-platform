import { counted } from '@ab/core';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { palette } from '../../../../../theme';
import { WeekdayTimePickerShowcase } from '../WeekdayTimePicker.showcase';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
const scheme = jest.mocked(useColorScheme);

const STATES = [
  'empty',
  'one-day',
  'count-reached',
  'free-every-week',
  'busy-later',
  'busy-this-week',
  'sales-blocked',
  'admin-overridable',
  'loading',
  'error',
  'long-arabic',
  'locked-day',
  'ltr',
];
const state = (key: string) => within(screen.getByTestId(`showcase-${key}`));

test('every docs/75 state renders, each day a named checkbox of 44 pt', async () => {
  await render(<WeekdayTimePickerShowcase />);
  STATES.forEach((key) => expect(screen.getByTestId(`showcase-${key}`)).toBeTruthy());
  const days = state('empty').getAllByRole('checkbox');
  expect(days).toHaveLength(7);
  days.forEach((day) => expect(StyleSheet.flatten(day.props.style).minHeight).toBe(44));
  expect(state('empty').getByRole('checkbox', { name: t.enums.weekday['5'] })).toBeTruthy();
});

test('the states say what they show', async () => {
  await render(<WeekdayTimePickerShowcase />);
  expect(state('free-every-week').getAllByText(t.courseDays.status.free)).toHaveLength(2);
  expect(state('sales-blocked').getByText(t.courseDays.status.blocked)).toBeTruthy();
  expect(state('admin-overridable').getByText(t.lessonTimes.unchecked)).toBeTruthy();
  expect(state('loading').getAllByText(t.common.loading).length).toBeGreaterThan(0);
  expect(state('error').getByText(t.booking.slotsError)).toBeTruthy();
  expect(state('long-arabic').getByText(t.booking.fewerDaysNote)).toBeTruthy();
  expect(state('locked-day').getByText(t.booking.dayLocked)).toBeTruthy();
  const busy = counted(t.courseDays.status.busyOn, 1);
  expect(state('busy-later').getByText(busy)).toBeTruthy();
  expect(state('busy-this-week').getByText(busy)).toBeTruthy();
});

test('count reached: a third day is refused aloud', async () => {
  await render(<WeekdayTimePickerShowcase />);
  const monday = state('count-reached').getByRole('checkbox', { name: t.enums.weekday['1'] });
  await fireEvent.press(monday);
  expect(state('count-reached').getByText(counted(t.courseDays.mostReached, 2))).toBeTruthy();
});

test('dark: a picked day takes the dark accent on its wash', async () => {
  scheme.mockReturnValue('dark');
  await render(<WeekdayTimePickerShowcase />);
  const sunday = state('one-day').getByRole('checkbox', { name: t.enums.weekday['0'] });
  expect(StyleSheet.flatten(sunday.props.style).backgroundColor).toBe(palette.dark.lapisWash);
});
