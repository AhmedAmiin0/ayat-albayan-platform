import { weekGrid } from '@ab/client-core';
import { render, screen } from '@testing-library/react-native';
import { BottomTabBarHeightContext } from 'expo-router/js-tabs';
import { CalendarWeek } from '../CalendarWeek';
import { DATES, handlers, LESSONS, weekOf, words } from './week.fixtures';

const mockFontScale = jest.fn(() => 1);
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 780, scale: 3, fontScale: mockFontScale() }),
}));

const later = weekGrid({
  lessons: LESSONS,
  dates: DATES,
  zone: 'Asia/Riyadh',
  maxColumns: 1,
  now: new Date('2026-10-01T10:15:00.000Z'),
});

test('a minute tick does not scroll the grid back: the opening offset is set once', async () => {
  const on = handlers();
  await render(<CalendarWeek view={weekOf(LESSONS)} {...words} {...on} />);
  const scroll = () => screen.getByTestId('calendar-week-scroll');
  const opened = scroll().props.contentOffset;
  await screen.rerender(<CalendarWeek view={later} {...words} {...on} />);
  expect(scroll().props.contentOffset).toEqual(opened);
});

test('the last hours end above the floating tab bar', async () => {
  await render(
    <BottomTabBarHeightContext value={100}>
      <CalendarWeek view={weekOf(LESSONS)} {...words} {...handlers()} />
    </BottomTabBarHeightContext>,
  );
  const scroll = screen.getByTestId('calendar-week-scroll');
  expect(scroll.props.contentContainerStyle).toMatchObject({ paddingBottom: 100 });
});
