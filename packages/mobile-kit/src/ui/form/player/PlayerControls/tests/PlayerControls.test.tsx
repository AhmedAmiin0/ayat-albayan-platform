import { initialPlayer } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import type { AudioPlayerControls } from '../../player.types';
import { PlayerControls } from '../PlayerControls';

function fakePlayer(status: 'paused' | 'playing'): AudioPlayerControls {
  return {
    state: { ...initialPlayer(), status, duration: 120 },
    toggle: jest.fn(),
    skip: jest.fn(),
    setSpeed: jest.fn(),
    seek: jest.fn(),
    startOver: jest.fn(),
  };
}

test('paused: play toggles, the arrows skip back and forward', async () => {
  const player = fakePlayer('paused');
  await render(<PlayerControls player={player} />);
  await fireEvent.press(screen.getByRole('button', { name: t.audioPlayer.play }));
  expect(player.toggle).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: t.audioPlayer.back }));
  expect(player.skip).toHaveBeenLastCalledWith(-1);
  await fireEvent.press(screen.getByRole('button', { name: t.audioPlayer.forward }));
  expect(player.skip).toHaveBeenLastCalledWith(1);
});

test('playing shows pause; a speed pill sets its speed, the current one checked', async () => {
  const player = fakePlayer('playing');
  await render(<PlayerControls player={player} />);
  expect(screen.getByRole('button', { name: t.audioPlayer.pause })).toBeTruthy();
  expect(screen.getByRole('radio', { name: '1×' }).props.accessibilityState).toMatchObject({
    checked: true,
  });
  await fireEvent.press(screen.getByRole('radio', { name: '2×' }));
  expect(player.setSpeed).toHaveBeenCalledWith(2);
});
