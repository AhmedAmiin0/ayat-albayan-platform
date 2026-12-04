import { useEffect, useRef, useState } from 'react';
import { useSendVoice } from '@/inbox/composer/voice/send-voice';
import { useVoiceAnim } from '@/inbox/composer/voice/use-voice-anim';
import { useVoiceRecorder } from '@/inbox/composer/voice/use-voice-recorder';
import type { VoiceNote } from '@/inbox/composer/voice/VoiceNoteLine';
import { IDLE, type VoiceEvent, voiceReducer } from '@/inbox/composer/voice/voice-machine';
import { usePressActions } from './use-press-actions';
import { useStartSteps } from './use-start-steps';
import { useTakeActions } from './use-take-actions';
import type { VoiceInput } from './use-voice.types';

/**
 * One chat's voice note: the state machine, the recorder and the send. The state is also kept in
 * a ref so a gesture's events see each transition at once (no double stop or send).
 */
export function useVoice({ phone, onError, busy }: VoiceInput) {
  const now = useRef(IDLE);
  const [state, setState] = useState(IDLE);
  const [note, setNote] = useState<VoiceNote>(null);
  const go = (e: VoiceEvent) => {
    now.current = voiceReducer(now.current, e);
    setState(now.current);
  };
  // One hook per declarator: the React Compiler cached an array of these refs and skipped them.
  const down = useRef(false),
    startedAt = useRef(0),
    keeping = useRef(false),
    aborted = useRef(false);
  const { drag, hint, settle } = useVoiceAnim();
  const sender = useSendVoice(phone);
  // A voice note started playing meanwhile: the recording is kept (keep).
  const interrupted = useRef<() => void>(() => undefined);
  const rec = useVoiceRecorder(() => interrupted.current());
  const refs = {
    nowRef: now,
    downRef: down,
    startedAtRef: startedAt,
    keepingRef: keeping,
    abortedRef: aborted,
  };
  const ctx = { ...refs, go, rec, sender, busy, onError, setNote, settle };
  const take = useTakeActions(ctx);
  useEffect(() => {
    interrupted.current = () => void take.keep();
  });
  const gestures = usePressActions(ctx, take, useStartSteps(ctx));
  return { state, note, ms: rec.ms, level: rec.level, drag, hint, keep: take.keep, ...gestures };
}
