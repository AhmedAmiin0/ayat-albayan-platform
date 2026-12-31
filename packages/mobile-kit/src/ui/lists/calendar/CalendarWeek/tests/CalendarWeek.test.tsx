import { counted } from '@ab/core';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { CalendarWeek } from '../CalendarWeek';
import { aCalendarItem } from '../../testing/calendar-item.builder';
import { DATES, handlers, LESSONS, weekOf, words } from './week.fixtures';

// jest-expo's window reports fontScale 2: start every test at the default 1.
const mockFontScale = jest.fn(() => 1);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 780, scale: 3, fontScale: mockFontScale() }),
}));
beforeEach(() => mockFontScale.mockReturnValue(1));

const draw = async (on = handlers(), lessons = LESSONS) => {
  await render(<CalendarWeek view={weekOf(lessons)} {...words} {...on} />);
  return on;
};

test('seven day heads Saturday to Friday; a head opens its day', async () => {
  const on = await draw();
  const heads = screen.getAllByTestId(/^calendar-head-/);
  expect(heads.map((h) => h.props.testID)).toEqual(DATES.map((d) => `calendar-head-${d}`));
  await fireEvent.press(screen.getByRole('button', { name: 'day 2026-09-29' }));
  expect(on.onDay).toHaveBeenCalledWith('2026-09-29');
});

test('a lone lesson shows its time and name, is named in full and opens the lesson', async () => {
  const on = await draw();
  const block = screen.getByRole('button', { name: 'Student A 07:00' });
  expect(block).toHaveTextContent(/07:00/);
  expect(block).toHaveTextContent(/Student A/);
  await fireEvent.press(block);
  expect(on.onItem).toHaveBeenCalledWith(LESSONS[0]);
});

test('lessons at the same time are one block with their count that opens the list', async () => {
  const on = await draw();
  const group = screen.getByRole('button', { name: '2 together' });
  expect(group).toHaveTextContent(counted(t.schedule.lessonCount, 2));
  await fireEvent.press(group);
  expect(on.onGroup).toHaveBeenCalledWith(
    expect.objectContaining({
      items: expect.arrayContaining([LESSONS[2], LESSONS[3]]),
      date: '2026-10-01',
    }),
  );
});

test('a cancelled lesson is struck through and outlined, not told by colour alone', async () => {
  await draw();
  const block = screen.getByRole('button', { name: 'Student B 10:00' });
  expect(block).toHaveStyle({ borderStyle: 'dashed' });
  expect(screen.getByText('10:00')).toHaveStyle({ textDecorationLine: 'line-through' });
});

test('a half-hour block keeps a 44pt target through its slop', async () => {
  await draw();
  const block = screen.getByRole('button', { name: 'Student B 10:00' });
  expect(block.props.hitSlop).toEqual({ top: 8, bottom: 8 });
});

test('the hour axis follows the hours given and «now» marks only its own day', async () => {
  await draw();
  const hidden = { includeHiddenElements: true };
  expect(screen.getByText('10h', hidden)).toBeOnTheScreen();
  expect(screen.queryByText('9h', hidden)).toBeNull();
  expect(screen.getAllByTestId('calendar-now', hidden)).toHaveLength(1);
});

test('the grid opens an hour before now', async () => {
  await draw();
  const scroll = screen.getByTestId('calendar-week-scroll');
  expect(scroll.props.contentOffset).toEqual({ x: 0, y: 14 });
});

test('large text grows the hours, so a half-hour block keeps one line that fits', async () => {
  mockFontScale.mockReturnValue(2);
  await draw();
  const block = screen.getByRole('button', { name: 'Student B 10:00' });
  expect(block).toHaveTextContent('10:00');
  expect(block).not.toHaveTextContent(/Student B/);
  expect(block).toHaveStyle({ height: expect.any(Number) });
});

test('each lesson block carries its status glyph; a group of lessons has none', async () => {
  await draw();
  const hidden = { includeHiddenElements: true };
  const cancelled = screen.getByRole('button', { name: 'Student B 10:00' });
  expect(within(cancelled).getByTestId('nuqta-struck', hidden)).toBeOnTheScreen();
  const lone = screen.getByRole('button', { name: 'Student A 07:00' });
  expect(within(lone).getByTestId('nuqta-fill', hidden)).toBeOnTheScreen();
  const group = screen.getByRole('button', { name: '2 together' });
  expect(within(group).queryByTestId(/^nuqta-/, hidden)).toBeNull();
});

test('late lessons: the block stays on the axis, a group is named by their real time', async () => {
  const late = (id: string, at: string) => aCalendarItem(id).at(at, 10);
  const group = jest.fn(() => 'late group');
  const lessons = [late('e', '23:50').build(), late('f', '23:50').build()];
  await render(<CalendarWeek view={weekOf(lessons)} {...words} group={group} {...handlers()} />);
  expect(group).toHaveBeenCalledWith(expect.objectContaining({ start: 1430, end: 1440 }));
  // Four hours of 56 points, and the last half hour of them.
  expect(screen.getByRole('button', { name: 'late group' })).toHaveStyle({ top: 196 });
});
