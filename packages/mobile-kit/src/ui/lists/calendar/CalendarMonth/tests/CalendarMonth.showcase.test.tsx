import { render, screen } from '@testing-library/react-native';
import { CalendarMonthShowcase } from '../CalendarMonth.showcase';

test('the showcase: the month in Arabic and in LTR, and an empty month', async () => {
  await render(<CalendarMonthShowcase />);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  expect(screen.getAllByTestId('calendar-today')).toHaveLength(3);
  expect(screen.getAllByText('08:00 Student B')).toHaveLength(2);
});

test('every day is a button with a hint that it opens the day', async () => {
  await render(<CalendarMonthShowcase />);
  const days = screen.getAllByTestId('calendar-day-2026-10-15');
  days.forEach((day) => {
    expect(day).toHaveProp('accessibilityRole', 'button');
    expect(day.props.accessibilityHint).toContain('day 2026-10-15');
  });
});
