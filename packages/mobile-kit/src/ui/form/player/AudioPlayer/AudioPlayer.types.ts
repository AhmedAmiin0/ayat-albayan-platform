import type { CreateAudioSource } from '../audio-source';

export interface AudioPlayerProps {
  /** The recording's or file's id: its saved stop. */
  id: string;
  /** A signed link (an hour). */
  url: string;
  /** The media, from the app (family: expo-audio; tests: a fake). The kit has no media module. */
  createSource: CreateAudioSource;
}
