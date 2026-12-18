import type { DayPick } from '@ab/schedule';
import { aWeeklyRead } from '@ab/shared/testing';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { t } from '../../../../../lib/i18n/i18n';
import { WeekdayTimePicker } from '../WeekdayTimePicker';
import type { WeekdayTimePickerProps } from '../WeekdayTimePicker.types';

type Over = Partial<WeekdayTimePickerProps>;

/** A sales course of 8 lessons from Sunday 4 Oct 2026 in Riyadh, the teacher free all week. */
const pickerProps = (over: Over): WeekdayTimePickerProps => ({
  days: [],
  onChange: jest.fn(),
  most: 2,
  read: { data: aWeeklyRead().build(), failed: false, retry: jest.fn() },
  course: { tz: 'Asia/Riyadh', startsOn: '2026-10-04', lessonsTotal: 8 },
  viewer: { tz: 'Asia/Riyadh', cycle: '24' },
  blockBusy: true,
  usual: null,
  next: { label: t.booking.next, onPress: jest.fn() },
  ...over,
});

/** The read with Sunday 17:00 busy on these dates. */
export const busyRead = (dates: readonly string[]) => ({
  data: aWeeklyRead().busy(0, '17:00', dates).build(),
  failed: false,
  retry: jest.fn(),
});

function Harness({ start, over }: { start: DayPick[]; over: Over }) {
  const [days, setDays] = useState(start);
  return <WeekdayTimePicker {...pickerProps(over)} days={days} onChange={setDays} />;
}

/** The picker holding its own days, as a screen does. */
export const renderPicker = async (start: DayPick[], over: Over = {}) =>
  render(<Harness start={start} over={over} />);

export const press = (role: 'checkbox' | 'radio' | 'button', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));

export const next = () => screen.getByRole('button', { name: t.booking.next });
