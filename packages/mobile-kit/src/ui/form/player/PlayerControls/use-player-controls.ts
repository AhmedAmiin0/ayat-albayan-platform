import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import type { PlayerControlsProps, PlayerControlsView } from './PlayerControls.types';
import { SPEED_OF } from './player-speeds';

export function usePlayerControls({ player }: PlayerControlsProps): PlayerControlsView {
  const { color } = useTheme();
  const playing = player.state.status === 'playing';
  return {
    playing,
    toggleLabel: playing ? t.audioPlayer.pause : t.audioPlayer.play,
    speed: `${player.state.speed}`,
    pickSpeed: (key) => player.setSpeed(SPEED_OF[key]),
    ten: { fontSize: type.size['2xs'], color: color.ink3 },
    ink: color.ink2,
    onLapis: color.onLapis,
  };
}
