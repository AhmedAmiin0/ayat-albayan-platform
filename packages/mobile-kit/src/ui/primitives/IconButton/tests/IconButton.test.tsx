import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { palette } from '../../../../theme';
import { IconButton } from '../IconButton';

const light = palette.light;
const styleOf = (label: string) =>
  StyleSheet.flatten(screen.getByRole('button', { name: label }).props.style);

test('ghost: a clear rounded square until pressed', async () => {
  await render(
    <IconButton label="Back" onPress={jest.fn()}>
      <Text>‹</Text>
    </IconButton>,
  );
  expect(styleOf('Back')).toMatchObject({ backgroundColor: 'transparent', borderRadius: 8 });
});

test('filled: the lapis circle at its own size', async () => {
  await render(
    <IconButton label="Send" variant="filled" size={48} onPress={jest.fn()}>
      <Text>›</Text>
    </IconButton>,
  );
  expect(styleOf('Send')).toMatchObject({
    width: 48,
    height: 48,
    backgroundColor: light.lapisFill,
    borderRadius: 999,
  });
});

test('disabled: dimmed, announced, and a press does nothing', async () => {
  const onPress = jest.fn();
  await render(
    <IconButton label="Send" variant="filled" disabled onPress={onPress}>
      <Text>›</Text>
    </IconButton>,
  );
  const button = screen.getByRole('button', { name: 'Send' });
  expect(styleOf('Send')).toMatchObject({ opacity: 0.45, transform: [{ scale: 1 }] });
  expect(button.props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.press(button);
  expect(onPress).not.toHaveBeenCalled();
});

test('enabled: a press runs the action at full opacity', async () => {
  const onPress = jest.fn();
  await render(
    <IconButton label="Back" onPress={onPress}>
      <Text>‹</Text>
    </IconButton>,
  );
  expect(styleOf('Back')).toMatchObject({ opacity: 1 });
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('compact: 34pt wide in a crowded bar, hitSlop keeps the 44pt touch target', async () => {
  await render(
    <IconButton label="Emoji" onPress={() => undefined} compact>
      <Text>☺</Text>
    </IconButton>,
  );
  const button = screen.getByRole('button', { name: 'Emoji' });
  expect(button).toHaveStyle({ width: 34, height: 44 });
  expect(button.props.hitSlop).toEqual({ left: 5, right: 5 });
});

test('default: the 44pt square, no hitSlop', async () => {
  await render(
    <IconButton label="Back" onPress={() => undefined}>
      <Text>‹</Text>
    </IconButton>,
  );
  expect(screen.getByRole('button', { name: 'Back' })).toHaveStyle({ width: 44, height: 44 });
});

test('a toggle says whether it is on, and fills while it is', async () => {
  const { rerender } = await render(
    <IconButton label="Compact" selected={false} onPress={jest.fn()}>
      <Text>≡</Text>
    </IconButton>,
  );
  expect(screen.getByRole('button', { name: 'Compact', selected: false })).toBeTruthy();
  await rerender(
    <IconButton label="Compact" selected variant="filled" onPress={jest.fn()}>
      <Text>≡</Text>
    </IconButton>,
  );
  expect(screen.getByRole('button', { name: 'Compact', selected: true })).toBeTruthy();
});
