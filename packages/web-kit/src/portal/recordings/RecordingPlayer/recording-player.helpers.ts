import type { PortalRecording } from '@ab/shared';
import type { ComponentType } from 'react';
import { AudioRecording } from './AudioRecording';
import type { Played } from './RecordingPlayer.types';
import { VideoRecording } from './VideoRecording';

/** An audio recording in the audio player; a video one (before 2026-10-06) with its picture. */
export const PLAYER: Record<PortalRecording['media'], ComponentType<Played>> = {
  audio: AudioRecording,
  video: VideoRecording,
};
