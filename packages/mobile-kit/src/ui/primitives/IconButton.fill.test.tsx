import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { palette } from '../../theme';
import { IconButton } from './IconButton';

const light = palette.light;

test('ghost: clear at rest', async () => {
  await render(
    <IconButton label="Back" onPress={() => undefined}>
      <Text>‹</Text>
    </IconButton>,
  );
  expect(screen.getByRole('button', { name: 'Back' })).toHaveStyle({
    backgroundColor: 'transparent',
  });
});

test('filled: the lapis circle at rest', async () => {
  await render(
    <IconButton label="Send" onPress={() => undefined} variant="filled">
      <Text>›</Text>
    </IconButton>,
  );
  expect(screen.getByRole('button', { name: 'Send' })).toHaveStyle({
    backgroundColor: light.lapisFill,
  });
});
