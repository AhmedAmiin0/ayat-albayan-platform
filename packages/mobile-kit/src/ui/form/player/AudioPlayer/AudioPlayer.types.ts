import type { ViewStyle } from 'react-native';
import type { CreateAudioSource } from '../audio-source.types';
import type { AudioPlayerControls } from '../player.types';

export interface AudioPlayerProps {
  /** The recording's or file's id: its saved stop. */
  id: string;
  /** A signed link (an hour). */
  url: string;
  /** The media, from the app (family: expo-audio; tests: a fake). The kit has no media module. */
  createSource: CreateAudioSource;
}

export interface AudioPlayerView {
  player: AudioPlayerControls;
  /** The saved stop, read on every save so the resume line follows it. */
  from: number;
  failed: boolean;
  card: ViewStyle[];
}
