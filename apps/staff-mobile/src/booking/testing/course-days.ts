import { partOfDay } from '@ab/schedule';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';

// Test-only: the course days step (WeekdayTimePicker and its start date) as a person uses it.

const weekdays: Record<string, string> = t.enums.weekday;
const dayBox = (weekday: number) =>
  screen.findByRole('checkbox', { name: weekdays[String(weekday)] ?? '' });

/** In the open sheet: the time's part of the day, its chip (course zone, 24 h) and «تم». */
async function pickTime(time: string) {
  const part = t.courseDays.partOfDay[partOfDay(time)];
  await fireEvent.press(await screen.findByRole('radio', { name: part }));
  await fireEvent.press(await screen.findByRole('radio', { name: new RegExp(`^${time}`) }));
  await fireEvent.press(screen.getByRole('button', { name: t.lessonTimes.ok }));
}

/** Ticks a weekday (its sheet opens) and picks its time. */
export async function pickDay(weekday: number, time: string) {
  await fireEvent.press(await dayBox(weekday));
  await pickTime(time);
}

/** Unticks a picked weekday. */
export const dropDay = async (weekday: number) => fireEvent.press(await dayBox(weekday));

type PickerConfirm = (event: unknown, at: Date) => void;

/** The first lesson's day «YYYY-MM-DD» on the mocked Expo date dialog (jest.setup.cjs). */
export async function pickStart(day: string) {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  await fireEvent.press(await screen.findByTestId('course-start-date'));
  const dialog = await screen.findByTestId('native-date-time-picker');
  const confirm = (dialog.props as { onValueChange: PickerConfirm }).onValueChange;
  await act(() => confirm({}, new Date(y, m - 1, d, 12)));
}

/** The query of the last weekly-slots read among these request paths. */
export function weeklyAsked(paths: readonly string[]): URLSearchParams {
  const path = paths.findLast((one) => one.includes('/booking/weekly-slots')) ?? '';
  return new URLSearchParams(path.split('?')[1] ?? '');
}
