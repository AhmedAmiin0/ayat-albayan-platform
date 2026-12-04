import type { RefObject } from 'react';
import type { useSendVoice } from '@/inbox/composer/voice/send-voice';
import type { useVoiceRecorder } from '@/inbox/composer/voice/use-voice-recorder';
import type { VoiceNote } from '@/inbox/composer/voice/VoiceNoteLine';
import type { Take, VoiceEvent, VoiceState } from '@/inbox/composer/voice/voice-machine';
import type { useVoice } from './use-voice';

export interface VoiceInput {
  phone: string;
  /** Why the voice note did not go (inbox.error.<code>), or null when a new one starts. */
  onError: (message: string | null) => void;
  /** Another send of this chat is in flight: one at a time. */
  busy: boolean;
}

/** What the voice actions share: the machine (also in a ref), the gesture flags and the tools. */
export interface VoiceCtx {
  nowRef: RefObject<VoiceState>;
  go: (e: VoiceEvent) => void;
  downRef: RefObject<boolean>;
  startedAtRef: RefObject<number>;
  keepingRef: RefObject<boolean>;
  abortedRef: RefObject<boolean>;
  rec: ReturnType<typeof useVoiceRecorder>;
  sender: ReturnType<typeof useSendVoice>;
  busy: boolean;
  onError: (message: string | null) => void;
  setNote: (note: VoiceNote) => void;
  settle: () => void;
}

export interface TakeActions {
  keep: () => Promise<void>;
  send: (take: Take) => Promise<void>;
  stopAndSend: () => Promise<void>;
  discard: (spoken: boolean) => Promise<void>;
}

export interface StartSteps {
  /** The recorder did not start: back to idle, and a blocked permission says so. */
  refused: (result: string) => void;
  liftedEarly: (locked: boolean) => boolean;
  drop: () => Promise<void>;
  goLive: (locked: boolean) => void;
}

export type VoiceUi = ReturnType<typeof useVoice>;
