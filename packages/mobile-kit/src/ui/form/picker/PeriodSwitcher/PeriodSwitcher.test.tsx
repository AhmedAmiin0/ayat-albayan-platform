import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { PeriodSwitcher } from './PeriodSwitcher';

const handlers = () => ({ onPrev: jest.fn(), onNext: jest.fn(), onToday: jest.fn() });
const labels = { label: 'week', prevLabel: 'earlier', nextLabel: 'later' };

test('the period label is a header; the arrows page back and forward', async () => {
  const on = handlers();
  await render(<PeriodSwitcher {...labels} {...on} current={false} />);
  expect(screen.getByRole('header', { name: 'week' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'earlier' }));
  await fireEvent.press(screen.getByRole('button', { name: 'later' }));
  expect(on.onPrev).toHaveBeenCalledTimes(1);
  expect(on.onNext).toHaveBeenCalledTimes(1);
});

test('away from today, the today pill jumps back', async () => {
  const on = handlers();
  await render(<PeriodSwitcher {...labels} {...on} current={false} />);
  await fireEvent.press(screen.getByRole('button', { name: t.schedule.today }));
  expect(on.onToday).toHaveBeenCalledTimes(1);
});

test('on the current period there is no today pill', async () => {
  await render(<PeriodSwitcher {...labels} {...handlers()} current />);
  expect(screen.queryByRole('button', { name: t.schedule.today })).toBeNull();
});

test('canPrev false disables the earlier arrow', async () => {
  const on = handlers();
  await render(<PeriodSwitcher {...labels} {...on} current canPrev={false} />);
  const prev = screen.getByRole('button', { name: 'earlier' });
  expect(prev.props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.press(prev);
  expect(on.onPrev).not.toHaveBeenCalled();
});

test('a long label or large text shrinks the label on its one line, never wraps the row', async () => {
  await render(<PeriodSwitcher {...labels} {...handlers()} current />);
  const label = screen.getByRole('header');
  expect(label.props.numberOfLines).toBe(1);
  expect(label.props.adjustsFontSizeToFit).toBe(true);
  expect(label).toHaveStyle({ flex: 1, minWidth: 0 });
});
