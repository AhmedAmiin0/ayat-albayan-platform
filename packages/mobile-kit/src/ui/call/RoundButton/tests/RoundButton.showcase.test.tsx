import { render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { RoundButtonShowcase } from '../RoundButton.showcase';

test('the showcase: four tones in an Arabic and an LTR row, each a named 64pt circle', async () => {
  await render(<RoundButtonShowcase />);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  const buttons = screen.getAllByRole('button');
  expect(buttons).toHaveLength(8);
  buttons.forEach((button) => expect(button).toHaveStyle({ width: 64, height: 64 }));
  expect(screen.getAllByRole('button', { name: t.calls.controls.mute, selected: true })).toHaveLength(2);
});
