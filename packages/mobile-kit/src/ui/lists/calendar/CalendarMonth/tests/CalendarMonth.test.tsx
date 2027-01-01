import { counted } from '@ab/core';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { BottomTabBarHeightContext } from 'expo-router/js-tabs';
import { palette } from '../../../../../theme';
import { t } from '../../../../../lib/i18n/i18n';
import { CalendarMonth } from '../CalendarMonth';
import { handlers, monthOf, words } from './month.fixtures';

const mockFontScale = jest.fn(() => 1);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 780, scale: 3, fontScale: mockFontScale() }),
}));
beforeEach(() => mockFontScale.mockReturnValue(1));

const draw = async (rows = 3, on = handlers()) => {
  await render(<CalendarMonth weeks={monthOf(rows)} {...words} {...on} />);
  return on;
};
const cell = (date: string) => screen.getByTestId(`calendar-day-${date}`);
const layout = (height: number) => ({
  nativeEvent: { layout: { width: 360, height, x: 0, y: 0 } },
});

test('whole weeks Saturday to Friday; a day opens that day', async () => {
  const on = await draw();
  expect(screen.getAllByTestId(/^calendar-day-/)).toHaveLength(42);
  expect(screen.getAllByTestId(/^calendar-day-/)[0]?.props.testID).toBe('calendar-day-2026-09-26');
  await fireEvent.press(cell('2026-10-15'));
  expect(on.onDay).toHaveBeenCalledWith('2026-10-15');
});

test('a busy day shows its first lines, then «+n» in the last row', async () => {
  await draw(3);
  expect(cell('2026-10-01')).toHaveTextContent(/07:00 Student A/);
  expect(cell('2026-10-01')).toHaveTextContent(/08:00 Student B/);
  expect(cell('2026-10-01')).not.toHaveTextContent(/Student C/);
  expect(cell('2026-10-01')).toHaveTextContent(t.scheduleViews.more.replace('{n}', '2'), {
    exact: false,
  });
});

test('the day is named in full: the day, the count, each lesson and how many more', async () => {
  await draw(3);
  const label: string = cell('2026-10-01').props.accessibilityLabel;
  expect(label).toContain('day 2026-10-01');
  expect(label).toContain(t.scheduleViews.lessonsCount.replace('{n}', '4'));
  expect(label).toContain('Student A 07:00');
  expect(label).toContain(counted(t.scheduleViews.moreCounted, 2));
  expect(cell('2026-10-01')).toHaveProp('accessibilityRole', 'button');
});

test('a cancelled line is struck through; today is marked; other months are dimmed', async () => {
  await draw(3);
  expect(screen.getByText('08:00 Student B')).toHaveStyle({ textDecorationLine: 'line-through' });
  expect(screen.getByTestId('calendar-today')).toHaveTextContent('1');
  const ink = (date: string) => within(cell(date)).getByText(String(Number(date.slice(8))));
  expect(ink('2026-09-26')).toHaveStyle({ color: palette.light.ink3 });
  expect(ink('2026-10-15')).toHaveStyle({ color: palette.light.ink });
});

test('the measured height says how many rows a day holds, «+n» row included', async () => {
  const on = await draw();
  await fireEvent(screen.getByTestId('calendar-month-scroll'), 'layout', layout(600));
  expect(on.onRows).toHaveBeenLastCalledWith(3);
  await fireEvent(screen.getByTestId('calendar-month-scroll'), 'layout', layout(900));
  expect(on.onRows).toHaveBeenLastCalledWith(4);
});

test('the floating tab bar is left free: rows fit the height above it, the end pads past it', async () => {
  const on = handlers();
  await render(
    <BottomTabBarHeightContext value={300}>
      <CalendarMonth weeks={monthOf(3)} {...words} {...on} />
    </BottomTabBarHeightContext>,
  );
  const scroll = screen.getByTestId('calendar-month-scroll');
  await fireEvent(scroll, 'layout', layout(900));
  expect(on.onRows).toHaveBeenLastCalledWith(3);
  expect(scroll.props.contentContainerStyle).toMatchObject({ paddingBottom: 300 });
});

test('large text holds fewer rows in the same height, never less than one', async () => {
  mockFontScale.mockReturnValue(2);
  const on = await draw();
  await fireEvent(screen.getByTestId('calendar-month-scroll'), 'layout', layout(600));
  expect(on.onRows).toHaveBeenLastCalledWith(1);
});

test('each month line carries its status glyph, so a cancelled one is not told by colour alone', async () => {
  await draw(3);
  const hidden = { includeHiddenElements: true };
  const today = within(cell('2026-10-01'));
  expect(today.getAllByTestId('nuqta-fill', hidden)).toHaveLength(1);
  expect(today.getAllByTestId('nuqta-struck', hidden)).toHaveLength(1);
});
