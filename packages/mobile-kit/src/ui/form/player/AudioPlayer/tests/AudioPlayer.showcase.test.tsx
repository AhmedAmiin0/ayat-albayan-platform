import { render, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { AudioPlayerShowcase } from '../AudioPlayer.showcase';

test('the showcase: a player and an LTR player, each with its controls', async () => {
  await render(<AudioPlayerShowcase />);
  expect(screen.getAllByTestId('player-toggle')).toHaveLength(2);
  expect(screen.getAllByRole('button', { name: t.audioPlayer.play })).toHaveLength(2);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
