import type { PlayerSpeed, PlayerState } from '@ab/client-core';
import type { CreateAudioSource } from './audio-source.types';

/** One recording's state and the commands its controls send. */
export interface AudioPlayerControls {
  state: PlayerState;
  toggle: () => void;
  skip: (direction: 1 | -1) => void;
  setSpeed: (speed: PlayerSpeed) => void;
  seek: (position: number) => void;
  startOver: () => void;
}

export interface PlayerEngineInput {
  id: string;
  url: string;
  /** The saved stop the media opens at. */
  startAt: number;
  createSource: CreateAudioSource;
}
