import { render, screen } from '@testing-library/react-native';
import { MarkedPageShowcase } from '../MarkedPage.showcase';

test('the showcase draws a tall marked page and a wide one in LTR', async () => {
  await render(<MarkedPageShowcase />);
  expect(screen.getAllByTestId('marked-page')).toHaveLength(2);
  expect(screen.getByTestId('showcase-ltr')).toBeTruthy();
  expect(
    screen.getByTestId('marked-page-band-yellow', { includeHiddenElements: true }),
  ).toBeTruthy();
});
