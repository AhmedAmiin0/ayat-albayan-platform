import { render, screen } from '@testing-library/react-native';
import { palette } from '../../../../../theme';
import { CalendarWeek } from '../CalendarWeek';
import { handlers, LESSONS, weekOf, words } from './week.fixtures';

const hidden = { includeHiddenElements: true };

const drawWith = async (now: { date: string; minute: number } | null) => {
  const view = { ...weekOf(LESSONS), now };
  await render(<CalendarWeek view={view} {...words} {...handlers()} />);
};

test('the now line is gold, not the red that marks a cancelled or bad lesson', async () => {
  await drawWith({ date: '2026-10-01', minute: 11 * 60 + 15 });
  const line = screen.getByTestId('calendar-now', hidden);
  expect(line).toHaveStyle({ backgroundColor: palette.light.gold });
  expect(line).not.toHaveStyle({ backgroundColor: palette.light.badSolid });
});

test('no now line when now is off the hours shown', async () => {
  await drawWith(null);
  expect(screen.queryByTestId('calendar-now', hidden)).toBeNull();
});

test('a now past the last hour or before the first is never drawn outside the grid', async () => {
  const { from, to } = weekOf(LESSONS).hours;
  await drawWith({ date: '2026-10-01', minute: to * 60 + 30 });
  expect(screen.queryByTestId('calendar-now', hidden)).toBeNull();
  await drawWith({ date: '2026-10-01', minute: from * 60 - 30 });
  expect(screen.queryByTestId('calendar-now', hidden)).toBeNull();
});
