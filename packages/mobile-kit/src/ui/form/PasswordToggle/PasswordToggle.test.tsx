import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { PasswordToggle } from './PasswordToggle';

test('hidden: one named toggle, unchecked, that answers a press', async () => {
  const onToggle = jest.fn();
  await render(<PasswordToggle shown={false} onToggle={onToggle} />);
  const toggle = screen.getByRole('togglebutton', { name: t.auth.showPassword });
  expect(toggle.props.accessibilityState).toMatchObject({ checked: false });
  await fireEvent.press(toggle);
  expect(onToggle).toHaveBeenCalledTimes(1);
});

test('shown: the same toggle is checked', async () => {
  await render(<PasswordToggle shown onToggle={jest.fn()} />);
  expect(screen.getByTestId('password-toggle').props.accessibilityState).toMatchObject({
    checked: true,
  });
});
