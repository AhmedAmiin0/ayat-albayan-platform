import { render, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { RingButtonShowcase } from '../RingButton.showcase';

test('the showcase: every face in an Arabic and an LTR column, each a named button', async () => {
  await render(<RingButtonShowcase />);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  const rtl = within(screen.getByTestId('showcase-rtl'));
  expect(rtl.getAllByRole('button')).toHaveLength(5);
  expect(rtl.getByText(t.lessonCall.button.limit)).toBeTruthy();
  expect(rtl.getByText(t.lessonCall.button.missed)).toBeTruthy();
});
