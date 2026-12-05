import { render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { BarCardShowcase } from '../BarCard.showcase';

const c = t.mobile.connection;

test('the showcase: every phase in Arabic, one LTR row, and a still row for Reduce Motion', async () => {
  await render(<BarCardShowcase />);
  expect(screen.getAllByTestId('connecting-bar')).toHaveLength(5);
  expect(screen.getAllByText(c.connecting)).toHaveLength(4);
  expect(screen.getAllByText(c.connected)).toHaveLength(1);
  expect(screen.getAllByText(c.checkInternet)).toHaveLength(1);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  expect(screen.getByTestId('showcase-still')).toBeOnTheScreen();
});

test('the showcase cards are read whole, politely, and take no touches', async () => {
  await render(<BarCardShowcase />);
  for (const card of screen.getAllByTestId('connecting-bar')) {
    expect(card).toHaveProp('accessibilityRole', 'text');
    expect(card).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(card).not.toHaveProp('onPress');
  }
});
