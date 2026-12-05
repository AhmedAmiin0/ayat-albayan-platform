import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape } from '../../../../theme';
import { PasswordToggle } from '../PasswordToggle';

test('a 44 pt toggle button at the inline end, named once', async () => {
  await render(<PasswordToggle shown={false} onToggle={jest.fn()} />);
  const toggle = screen.getByRole('togglebutton', { name: t.auth.showPassword });
  expect(toggle).toHaveProp('testID', 'password-toggle');
  expect(toggle).toHaveStyle({ position: 'absolute', end: 0, width: shape.control.touch });
});

test('its checked state says whether the text is shown', async () => {
  const { rerender } = await render(<PasswordToggle shown={false} onToggle={jest.fn()} />);
  expect(screen.getByTestId('password-toggle')).toHaveProp('accessibilityState', {
    checked: false,
  });
  await rerender(<PasswordToggle shown onToggle={jest.fn()} />);
  expect(screen.getByTestId('password-toggle')).toHaveProp('accessibilityState', { checked: true });
});

test('a press calls onToggle once', async () => {
  const onToggle = jest.fn();
  await render(<PasswordToggle shown={false} onToggle={onToggle} />);
  await fireEvent.press(screen.getByTestId('password-toggle'));
  expect(onToggle).toHaveBeenCalledTimes(1);
});
