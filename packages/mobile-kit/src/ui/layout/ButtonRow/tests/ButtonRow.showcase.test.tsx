import { render, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { ButtonRowShowcase } from '../ButtonRow.showcase';

test('the showcase: a pair, three peers, a lone button and an LTR pair', async () => {
  await render(<ButtonRowShowcase />);
  expect(screen.getAllByTestId('button-row-cell')).toHaveLength(8);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  const ltr = within(screen.getByTestId('showcase-ltr'));
  expect(ltr.getByRole('button', { name: t.common.save })).toBeOnTheScreen();
});

test('every showcase button is a named button', async () => {
  await render(<ButtonRowShowcase />);
  expect(screen.getAllByRole('button', { name: t.common.save })).toHaveLength(4);
  expect(screen.getAllByRole('button', { name: t.common.cancel })).toHaveLength(2);
  expect(screen.getByRole('button', { name: t.common.delete })).toBeOnTheScreen();
});
