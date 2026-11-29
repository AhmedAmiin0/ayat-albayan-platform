import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { shape, space } from '../../../../theme';
import { MenuSheet } from '../MenuSheet';

test('the sheet body is drawn from the spacing and radius tokens', async () => {
  await render(
    <MenuSheet open label="menu" testID="menu" onClose={() => undefined}>
      <Text>row</Text>
    </MenuSheet>,
  );
  expect(screen.getByTestId('menu')).toHaveStyle({
    gap: space[2],
    padding: space[4],
    paddingBottom: space[6],
    borderTopStartRadius: shape.radius.lg,
    borderTopEndRadius: shape.radius.lg,
  });
});
