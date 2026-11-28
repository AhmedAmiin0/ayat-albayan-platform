import { render, screen } from '@testing-library/react-native';
import { FormLabel } from './FormLabel';

test('a plain label is read as written', async () => {
  await render(<FormLabel>الاسم</FormLabel>);
  expect(screen.getByText('الاسم')).toBeTruthy();
  expect(screen.queryByText('الاسم *')).toBeNull();
});

test('a required label draws the star; a screen reader hears it without one', async () => {
  await render(<FormLabel required>الاسم</FormLabel>);
  expect(screen.getByText('الاسم *').props.accessibilityLabel).toBe('الاسم');
});
