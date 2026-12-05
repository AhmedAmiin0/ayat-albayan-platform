import { render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { FormLabelShowcase } from '../FormLabel.showcase';

test('the showcase: an optional, a required and an LTR label', async () => {
  await render(<FormLabelShowcase />);
  expect(screen.getByText(t.reschedule.pickDay)).toBeOnTheScreen();
  expect(screen.getByText(`${t.booking.freeSlots} *`)).toBeOnTheScreen();
  expect(screen.getByLabelText(t.booking.freeSlots)).toBeOnTheScreen();
  expect(screen.getByText('Day')).toBeOnTheScreen();
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
