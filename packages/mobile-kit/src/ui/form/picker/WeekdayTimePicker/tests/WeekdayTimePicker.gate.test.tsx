import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { calendarDayText } from '@ab/time';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { locale } from '../../../../../lib/i18n/locale';
import { next, press, renderPicker } from './picker-props';

const at = (weekday: number, time: string | null) => ({ weekday, time });
const dayText = (date: string) => calendarDayText(date, locale, { day: 'numeric', month: 'long' });

test('Next names what is missing: a day, then its time', async () => {
  await renderPicker([]);
  expect(next()).toBeDisabled();
  expect(screen.getByText(t.booking.noDays)).toBeTruthy();
  await press('checkbox', t.enums.weekday['0']);
  await press('button', t.lessonTimes.ok);
  expect(next()).toBeDisabled();
  expect(screen.getByText(t.booking.pickDayTimes)).toBeTruthy();
  expect(screen.getByText(t.courseDays.status.none)).toBeTruthy();
});

test('a renewal carrying more days than its plan keeps Next shut until one goes', async () => {
  await renderPicker([at(0, '17:00'), at(2, '17:00'), at(4, '17:00')], { most: 2 });
  expect(next()).toBeDisabled();
  expect(screen.getByText(pickUpToProgress(t.booking, 3, 2) ?? '')).toBeTruthy();
  await press('checkbox', t.enums.weekday['2']);
  expect(next()).toBeEnabled();
});

test('fewer days than the plan: the same lessons over more weeks', async () => {
  const onPress = jest.fn();
  await renderPicker([at(0, '17:00')], { most: 3, next: { label: t.booking.next, onPress } });
  expect(screen.getByText(t.booking.fewerDaysNote)).toBeTruthy();
  await fireEvent.press(next());
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('the lesson dates: N lessons first to last, by weekday in week order', async () => {
  await renderPicker([at(0, '17:00'), at(4, '18:00')]);
  const title = counted(t.courseDays.preview.count, 8)
    .replace('{first}', dayText('2026-10-04'))
    .replace('{last}', dayText('2026-10-29'));
  expect(screen.getByText(title)).toBeTruthy();
  const thursday = within(screen.getByTestId('lesson-dates-4'));
  const dates = ['2026-10-08', '2026-10-15', '2026-10-22', '2026-10-29'].map(dayText);
  expect(thursday.getByText(dates.join(t.common.listSeparator))).toBeTruthy();
});

test('a day not timed yet still places its dates under its name', async () => {
  await renderPicker([at(0, '17:00'), at(4, null)]);
  await press('button', t.lessonTimes.ok);
  expect(within(screen.getByTestId('lesson-dates-4')).getByText(t.enums.weekday['4'])).toBeTruthy();
});

test('loading: the rows and Next wait for the read', async () => {
  const read = { data: undefined, failed: false, retry: jest.fn() };
  await renderPicker([at(0, '17:00')], { read, most: 1 });
  expect(screen.getAllByText(t.common.loading)).toHaveLength(2);
  expect(next()).toBeDisabled();
});

test('the read failed: it says so and retry asks again', async () => {
  const read = { data: undefined, failed: true, retry: jest.fn() };
  await renderPicker([at(0, '17:00')], { read, most: 1 });
  expect(screen.getByText(t.booking.slotsError)).toBeTruthy();
  await press('button', t.mobile.retry);
  expect(read.retry).toHaveBeenCalledTimes(1);
});

test('a time off the read’s grid (a course’s old time) is left to the review', async () => {
  await renderPicker([at(0, '16:40')], { most: 1 });
  expect(screen.getAllByText(t.lessonTimes.unchecked).length).toBeGreaterThan(0);
});

test('the days a week come from the plan: a third day is refused while two are picked', async () => {
  await renderPicker([at(0, '17:00'), at(4, '18:00')]);
  await press('checkbox', t.enums.weekday['1']);
  expect(screen.getByText(counted(t.courseDays.mostReached, 2))).toBeTruthy();
  expect(screen.queryByTestId('time-sheet-1')).toBeNull();
});
