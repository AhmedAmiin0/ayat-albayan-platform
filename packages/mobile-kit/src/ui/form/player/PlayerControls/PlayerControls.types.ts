import type { PlayerSpeed } from '@ab/client-core';
import type { AudioPlayerControls } from '../use-audio-player';

export type SpeedKey = `${PlayerSpeed}`;

export interface PlayerControlsProps {
  player: AudioPlayerControls;
}
