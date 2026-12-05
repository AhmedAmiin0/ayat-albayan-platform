import type { PlayerSpeed } from '@ab/client-core';
import type { TextStyle } from 'react-native';
import type { AudioPlayerControls } from '../player.types';

export interface PlayerControlsProps {
  player: AudioPlayerControls;
}

export type SpeedKey = `${PlayerSpeed}`;

export interface PlayerControlsView {
  playing: boolean;
  toggleLabel: string;
  speed: SpeedKey;
  pickSpeed: (key: SpeedKey) => void;
  /** The «10» beside each skip arrow. */
  ten: TextStyle;
  ink: string;
  onLapis: string;
}
