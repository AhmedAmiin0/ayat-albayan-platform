import { counted } from '@ab/core';
import { aWeeklyRead } from '@ab/shared/testing';
import { calendarDayText } from '@ab/time';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { locale } from '../../../../../lib/i18n/locale';
import { busyRead, next, press, renderPicker } from './picker-props';

const sep = t.common.listSeparator;
const part = t.courseDays.partOfDay;
const sunday = t.enums.weekday['0'];
const sundayAt = (time: string) => t.booking.dayAt.replace('{day}', sunday).replace('{time}', time);
const busyWeeks = counted(t.courseDays.status.busyOn, 1);
const dayText = (date: string) => calendarDayText(date, locale, { day: 'numeric', month: 'long' });
const riyadh = (lessonsTotal: number) => ({ tz: 'Asia/Riyadh', startsOn: '2026-10-04', lessonsTotal });

test('a day ticked opens its sheet; a chip sets the time and «تم» closes it', async () => {
  await renderPicker([]);
  expect(screen.queryByTestId('time-sheet-0')).toBeNull();
  await press('checkbox', sunday);
  expect(screen.getByTestId('time-sheet-0')).toBeTruthy();
  expect(screen.getByRole('radio', { name: part.morning })).toBeChecked();
  await press('radio', part.evening);
  await press('radio', '17:00');
  const picked = `17:00${sep}${t.courseDays.status.picked}`;
  expect(screen.getByRole('radio', { name: picked })).toBeChecked();
  await press('button', t.lessonTimes.ok);
  expect(screen.queryByTestId('time-sheet-0')).toBeNull();
  expect(screen.getByText(t.courseDays.status.free)).toBeTruthy();
  expect(screen.getAllByText(sundayAt('17:00'))).toHaveLength(2);
});

test('a day with its time stays closed; its row reopens the sheet on that time’s part', async () => {
  await renderPicker([{ weekday: 0, time: '21:00' }]);
  expect(screen.queryByTestId('time-sheet-0')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(sundayAt('21:00')) }));
  expect(screen.getByTestId('time-sheet-0')).toBeTruthy();
  expect(screen.getByRole('radio', { name: part.evening })).toBeChecked();
});

test('the course time opens its own part; a part with no time that day cannot be chosen', async () => {
  const data = aWeeklyRead().only(0, ['17:00', '17:30']).build();
  const read = { data, failed: false, retry: jest.fn() };
  await renderPicker([{ weekday: 0, time: null }], { usual: '17:00', read });
  expect(screen.getByRole('radio', { name: part.evening })).toBeChecked();
  expect(screen.getByRole('radio', { name: part.morning })).toBeDisabled();
});

test('night runs past midnight: 22:00 first and 04:30 last', async () => {
  await renderPicker([{ weekday: 0, time: null }], { usual: '23:00' });
  const names = screen.getAllByRole('radio').map((one) => String(one.props.accessibilityLabel));
  const clocks = names.filter((name) => /^\d\d:\d\d$/.test(name));
  expect(clocks[0]).toBe('22:00');
  expect(clocks.at(-1)).toBe('04:30');
  expect(clocks).toHaveLength(14);
});

test('sales: a time busy in some week is disabled with the reason and its dates in words', async () => {
  await renderPicker([{ weekday: 0, time: null }], { read: busyRead(['2026-10-18']) });
  await press('radio', part.evening);
  const busy = screen.getByRole('radio', { name: `17:00${sep}${busyWeeks}` });
  expect(busy).toBeDisabled();
  expect(busy.props.accessibilityHint).toBe(t.courseDays.status.blocked);
  expect(screen.getByText(`▲ ${busyWeeks}`)).toBeTruthy();
  expect(screen.getByText(/^▲ 17:00: /)).toBeTruthy();
  expect(screen.getByText(t.courseDays.status.blocked)).toBeTruthy();
});

test('admin: a busy time stays; Next opens with the review line; the dates mark it', async () => {
  const read = busyRead(['2026-10-18']);
  const over = { read, course: riyadh(4), most: 1, blockBusy: false };
  await renderPicker([{ weekday: 0, time: '17:00' }], over);
  expect(screen.getByText(busyWeeks)).toBeTruthy();
  expect(next()).toBeEnabled();
  expect(screen.getByText(t.lessonTimes.unchecked)).toBeTruthy();
  const clash = t.courseDays.preview.clash.replace('{date}', dayText('2026-10-18'));
  expect(screen.getByText(clash)).toBeTruthy();
  expect(screen.getByText(new RegExp(`▲ ${dayText('2026-10-18')}`))).toBeTruthy();
});

test('admin: a busy chip can still be picked', async () => {
  const over = { read: busyRead(['2026-10-18']), blockBusy: false, usual: '17:00' };
  await renderPicker([{ weekday: 0, time: null }], over);
  const busy = screen.getByRole('radio', { name: `17:00${sep}${busyWeeks}` });
  expect(busy).toBeEnabled();
  await fireEvent.press(busy);
  expect(screen.getByRole('radio', { name: `17:00${sep}${t.courseDays.status.picked}` })).toBeChecked();
});

test('sales: a picked time busy in some week keeps Next shut and says why', async () => {
  await renderPicker([{ weekday: 0, time: '17:00' }], { read: busyRead(['2026-10-25']), most: 1 });
  expect(next()).toBeDisabled();
  expect(screen.getByText(t.courseDays.status.blocked)).toBeTruthy();
});

test('a clash after the last lesson does not count', async () => {
  const over = { read: busyRead(['2026-10-25']), course: riyadh(2), most: 1 };
  await renderPicker([{ weekday: 0, time: '17:00' }], over);
  expect(screen.getByText(t.courseDays.status.free)).toBeTruthy();
  expect(next()).toBeEnabled();
});
