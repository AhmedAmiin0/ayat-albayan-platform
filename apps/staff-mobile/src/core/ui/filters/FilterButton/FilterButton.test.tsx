import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { FilterButton } from './FilterButton';

const F = t.mobile.filters;

test('no filter on: named «التصفية», no badge', async () => {
  await render(<FilterButton count={0} onPress={jest.fn()} testID="f" />);
  expect(screen.getByRole('button', { name: F.button })).toBeTruthy();
  expect(screen.queryByTestId('f-badge')).toBeNull();
});

test('two filters on: the badge counts them and the name says so', async () => {
  const onPress = jest.fn();
  await render(<FilterButton count={2} onPress={onPress} testID="f" />);
  expect(screen.getByTestId('f-badge')).toHaveTextContent('2');
  await fireEvent.press(screen.getByRole('button', { name: `${F.button}، ${F.active.two}` }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('the badge sits on the icon, out of the row flow', async () => {
  await render(<FilterButton count={1} onPress={jest.fn()} testID="f" />);
  expect(screen.getByTestId('f-badge')).toHaveStyle({ position: 'absolute' });
});

test('a large text size never spills the count out of its 16 dp badge (the name says it)', async () => {
  await render(<FilterButton count={3} onPress={jest.fn()} testID="f" />);
  expect(screen.getByText('3').props.allowFontScaling).toBe(false);
});
