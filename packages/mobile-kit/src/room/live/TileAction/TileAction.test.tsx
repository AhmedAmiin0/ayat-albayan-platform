import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { palette, shape } from '../../../theme';
import { TileAction } from './TileAction';

const button = () => screen.getByRole('button', { name: 'zoom' });

test('a labelled button over the tile that draws its icon in the inverse ink', async () => {
  const onPress = jest.fn();
  const icon = jest.fn((ink: string) => <Text>{ink}</Text>);
  await render(<TileAction label="zoom" busy={false} onPress={onPress} icon={icon} />);
  expect(icon).toHaveBeenCalledWith(palette.light.onInverse);
  expect(button()).toHaveStyle({ width: shape.control.touch, height: shape.control.touch });
  await fireEvent.press(button());
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('busy: it says so, shows no icon and takes no tap', async () => {
  const onPress = jest.fn();
  await render(<TileAction label="zoom" busy onPress={onPress} icon={() => <Text>icon</Text>} />);
  expect(screen.getByRole('button', { name: 'zoom', busy: true, disabled: true })).toBeTruthy();
  expect(screen.queryByText('icon')).toBeNull();
  await fireEvent.press(button());
  expect(onPress).not.toHaveBeenCalled();
});
