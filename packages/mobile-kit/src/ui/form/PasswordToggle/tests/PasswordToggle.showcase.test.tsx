import { render, screen } from '@testing-library/react-native';
import { PasswordToggleShowcase } from '../PasswordToggle.showcase';

test('the showcase: a hidden and a shown toggle, and an LTR row', async () => {
  await render(<PasswordToggleShowcase />);
  const toggles = screen.getAllByTestId('password-toggle');
  expect(toggles).toHaveLength(3);
  expect(toggles.filter((toggle) => toggle.props.accessibilityState?.checked)).toHaveLength(1);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
