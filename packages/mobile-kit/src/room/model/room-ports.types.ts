import type { AudioOutput } from './audio-output';

/** A camera opened before joining: its stream for the preview, and how to close it. */
export interface PreviewCamera {
  streamUrl: string;
  stop: () => void;
}

/** `refused` = the phone said no (an iPhone asks only then); null = it did not start. */
export type PreviewAnswer = PreviewCamera | 'refused' | null;

export interface RoomAudio {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  /** The output LiveKit chose (a headset or bluetooth first); null where the OS routes (iOS). */
  current: () => Promise<AudioOutput | null>;
  /** The speaker button: the next output (Android), or the system's route picker (iOS). */
  next: (current: AudioOutput | null) => Promise<AudioOutput | null>;
}

/** Keeps the phone's screen on during a live lesson; a build without it does nothing. */
export interface ScreenAwake {
  keepOn: () => void;
  allowOff: () => void;
}
