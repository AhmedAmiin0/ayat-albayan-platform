import { render, screen } from '@testing-library/react-native';
import { type } from '../../../../theme';
import { FormLabel } from '../FormLabel';

test('an optional label shows and speaks its text in the field label type', async () => {
  await render(<FormLabel>اليوم</FormLabel>);
  const label = screen.getByText('اليوم');
  expect(label.props.accessibilityLabel).toBeUndefined();
  expect(label).toHaveStyle({ fontFamily: type.ui[600], fontSize: type.size.xs });
});

test('a required label draws the star but speaks the label alone', async () => {
  await render(<FormLabel required>اليوم</FormLabel>);
  expect(screen.getByText('اليوم *')).toBeOnTheScreen();
  expect(screen.getByLabelText('اليوم')).toBeOnTheScreen();
});
