import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import { palette } from '../../../../theme';
import { ChoiceRowShowcase } from '../ChoiceRow.showcase';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
const scheme = jest.mocked(useColorScheme);

const chosen = () => screen.getAllByRole('radio', { checked: true });
const lookOf = (row: { props: Record<string, unknown> }): Record<string, unknown> =>
  StyleSheet.flatten(row.props.style as never);

test('every state renders: one chosen row a group, one disabled, and a press moves it', async () => {
  await render(<ChoiceRowShowcase />);
  expect(screen.getAllByRole('radio', { disabled: true })).toHaveLength(1);
  expect(chosen()).toHaveLength(2);
  const [first, second] = screen.getAllByRole('radio');
  if (!first || !second) throw new Error('two rows expected');
  expect(first.props.accessibilityState.checked).toBe(true);
  await fireEvent.press(second);
  expect(screen.getAllByRole('radio')[0]?.props.accessibilityState.checked).toBe(false);
  expect(screen.getAllByRole('radio')[1]?.props.accessibilityState.checked).toBe(true);
  expect(chosen()).toHaveLength(2);
});

test('an LTR group stands beside the RTL one', async () => {
  await render(<ChoiceRowShowcase />);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});

test('dark: the chosen row takes the dark wash, its edge the accent that reads on it', async () => {
  scheme.mockReturnValue('dark');
  await render(<ChoiceRowShowcase />);
  for (const row of chosen()) {
    expect(lookOf(row)).toMatchObject({
      backgroundColor: palette.dark.lapisWash,
      borderColor: palette.dark.lapis,
    });
  }
});
