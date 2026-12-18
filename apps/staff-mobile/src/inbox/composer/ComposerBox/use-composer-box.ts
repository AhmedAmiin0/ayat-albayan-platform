import { useState } from 'react';
import { voiceSupported } from '@/inbox/composer/voice/voice-support';
import type { ComposerBoxProps, Voice } from './ComposerBox.types';

const NO_VOICE: Voice = { ui: null, inCall: false };

export function useComposerBox(p: ComposerBoxProps) {
  const [supported] = useState(voiceSupported);
  return { records: p.staff && supported, noVoice: NO_VOICE };
}
