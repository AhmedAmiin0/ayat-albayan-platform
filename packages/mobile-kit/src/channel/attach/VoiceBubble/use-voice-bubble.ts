import { useVoice } from '../use-voice';
import type { VoiceBubbleProps } from './VoiceBubble.types';

export function useVoiceBubble({ url, durationMs }: Pick<VoiceBubbleProps, 'url' | 'durationMs'>) {
  const voice = useVoice({ url, durationMs });
  return { voice };
}
