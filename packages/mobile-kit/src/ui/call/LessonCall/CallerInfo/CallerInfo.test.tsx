import { render, screen } from '@testing-library/react-native';
import { callScreen } from '@ab/catalog';
import { CallerInfo } from './CallerInfo';

test.each(['dark', 'light'] as const)('%s: title, subtitle and chip in their inks', async (s) => {
  const c = callScreen[s];
  await render(<CallerInfo c={c} name="محمد" subtitle="يرنّ عليك" chip="حلقة 7:00 م" />);
  expect(screen.getByRole('header', { name: 'محمد' })).toHaveStyle({ color: c.title });
  expect(screen.getByText('يرنّ عليك')).toHaveStyle({ color: c.body });
  expect(screen.getByText('حلقة 7:00 م')).toHaveStyle({ color: c.chipInk });
  expect(screen.getByTestId('call-chip')).toHaveStyle({
    backgroundColor: c.chipFill,
    borderColor: c.chipEdge,
  });
});
