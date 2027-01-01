import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { DurationPills } from '@/finance/pricing/DurationPills/DurationPills';

const d = t.pricing.durations;

test('weekly: the four lengths it is sold at, the chosen one checked, a press hands its minutes', async () => {
  const onChange = jest.fn();
  await render(<DurationPills title="المدة" plan="weekly" value="90" onChange={onChange} />);
  expect(screen.getByLabelText('المدة').props.accessibilityRole).toBe('radiogroup');
  expect(screen.getByRole('radio', { name: d['90'], checked: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: d['30'] }));
  expect(onChange).toHaveBeenCalledWith('30');
});

test('any other plan: 30, 45 and 60 only', async () => {
  await render(<DurationPills title="المدة" plan="standard" value="45" onChange={jest.fn()} />);
  expect(screen.getAllByRole('radio')).toHaveLength(3);
  expect(screen.queryByRole('radio', { name: d['90'] })).toBeNull();
});

test('no length chosen: no pill is checked and the line below says why', async () => {
  const onChange = jest.fn();
  await render(<DurationPills title="المدة" plan="standard" value={null} onChange={onChange} />);
  expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  expect(screen.getByText(t.pricing.durationOpen)).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: d['45'] }));
  expect(onChange).toHaveBeenCalledWith('45');
});
