import { render, screen } from '@testing-library/react-native';
import { shape, type } from '../../../../theme';
import { ListRowTitleShowcase } from '../ListRowTitle.showcase';

test('the showcase: a plain row, a quiet meta, a linked header and an LTR row', async () => {
  await render(<ListRowTitleShowcase />);
  expect(screen.getAllByText('سهيلة')).toHaveLength(3);
  expect(screen.getByText('Suhaila')).toBeOnTheScreen();
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});

test('the showcase link is a spoken link with a 44 pt target', async () => {
  await render(<ListRowTitleShowcase />);
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(2);
  for (const link of links) {
    expect(link.props.accessibilityLabel).toBeTruthy();
    const slop = link.props.hitSlop as { top: number; bottom: number };
    expect(type.lineHeight(type.size.lg) + slop.top + slop.bottom).toBeGreaterThanOrEqual(
      shape.control.touch,
    );
  }
});
