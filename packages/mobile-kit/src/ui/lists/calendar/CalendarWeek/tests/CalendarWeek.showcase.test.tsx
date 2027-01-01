import { render, screen } from '@testing-library/react-native';
import { CalendarWeekShowcase } from '../CalendarWeek.showcase';

test('the showcase: a full week in Arabic and in LTR, and an empty week', async () => {
  await render(<CalendarWeekShowcase />);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  expect(screen.getAllByRole('button', { name: '2 lessons' })).toHaveLength(2);
  expect(screen.getAllByTestId('calendar-head-2026-10-01')).toHaveLength(3);
});

test('every block is a named button, the past-midnight one told on both days', async () => {
  await render(<CalendarWeekShowcase />);
  const late = screen.getAllByRole('button', { name: /^Student E/ });
  expect(late).toHaveLength(4);
  expect(late.map((b) => b.props.accessibilityLabel)).toEqual(
    expect.arrayContaining([expect.stringMatching(/Student E 20:30.+/)]),
  );
});
