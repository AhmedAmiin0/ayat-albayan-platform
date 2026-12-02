import { resumeAt } from '@ab/client-core';
import { useRecordingPlayback } from '../use-audio-player';
import { useResumeMap } from '../use-resume';
import type { AudioPlayerProps } from './AudioPlayer.types';

export function useAudioPlayer({
  id,
  url,
  createSource,
}: Pick<AudioPlayerProps, 'id' | 'url' | 'createSource'>) {
  const from = resumeAt(useResumeMap(), id);
  const player = useRecordingPlayback({ id, url, startAt: from, createSource });
  return { from, player };
}
