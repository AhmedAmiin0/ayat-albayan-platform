import { render, screen } from '@testing-library/react-native';
import { type } from '../../../theme';
import { WarnLine } from './WarnLine';

test('a warning beside a pick: its text, read by the screen reader', async () => {
  await render(<WarnLine message="خارج الأوقات" />);
  expect(screen.getByText('خارج الأوقات')).toBeTruthy();
  expect(screen.getByRole('text', { name: 'خارج الأوقات' })).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('in the place of a title: larger, and read at once as an alert', async () => {
  await render(<WarnLine message="خارج الأوقات" title />);
  const alert = screen.getByRole('alert', { name: 'خارج الأوقات' });
  expect(alert).toHaveStyle({ fontSize: type.size.lg });
  expect(alert).toHaveProp('accessibilityLiveRegion', 'polite');
});
