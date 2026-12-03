import { formatClock } from '@ab/client-core';
import { useVoiceNote } from '@ab/web-kit/components/channel/media/use-voice-note';
import type { Props } from './VoiceBubble.types';

export function useVoiceBubble({ file }: Pick<Props, 'file'>) {
  const note = useVoiceNote(file.duration_ms);
  const playing = note.state.status === 'playing';
  const moved = playing || note.state.position > 0;
  const clock = formatClock(moved ? note.state.position : note.duration);
  return { note, playing, clock };
}
