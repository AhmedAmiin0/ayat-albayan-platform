import { render, screen } from '@testing-library/react-native';
import { LiquidGlassShowcase } from '../LiquidGlass.showcase';

test('the showcase: the glass under an Arabic and an LTR label, each in a 54pt capsule', async () => {
  await render(<LiquidGlassShowcase />);
  expect(screen.getAllByTestId(/^showcase-glass/, { includeHiddenElements: true })).toHaveLength(2);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  screen
    .getAllByTestId(/^showcase-(rtl|ltr)$/)
    .forEach((capsule) => expect(capsule).toHaveStyle({ height: 54, borderRadius: 27 }));
});
