import { useState } from 'react';
import { voiceSupported } from '@/inbox/composer/voice/voice-support';
import type { OpenRowProps } from './OpenRow.types';

/** Voice notes only for staff, and only where the APK records. */
export function useOpenRow(p: OpenRowProps) {
  const [records] = useState(voiceSupported);
  return { voice: p.staff && records };
}
