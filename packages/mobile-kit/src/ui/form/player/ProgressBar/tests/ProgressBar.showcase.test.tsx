import { render, screen } from '@testing-library/react-native';
import { ProgressBarShowcase } from '../ProgressBar.showcase';

test('the showcase: an empty, a half and an unknown bar, and an LTR row', async () => {
  await render(<ProgressBarShowcase />);
  expect(screen.getAllByTestId('player-seek')).toHaveLength(4);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
