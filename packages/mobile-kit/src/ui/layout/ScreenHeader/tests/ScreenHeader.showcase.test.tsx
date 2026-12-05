import { render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { ScreenHeaderShowcase } from '../ScreenHeader.showcase';

test('the showcase: a screen title with its count, a sheet title with back, and an LTR row', async () => {
  await render(<ScreenHeaderShowcase />);
  expect(screen.getAllByRole('header')).toHaveLength(3);
  expect(screen.getByRole('header', { name: `${t.mobile.today} · 3` })).toBeOnTheScreen();
  expect(screen.getByText(t.common.saved)).toBeOnTheScreen();
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});

test('the sheet title keeps its back button named for screen readers, at the start', async () => {
  await render(<ScreenHeaderShowcase />);
  const back = screen.getByRole('button', { name: t.common.back });
  expect(back).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: t.common.edit })).toBeOnTheScreen();
});
