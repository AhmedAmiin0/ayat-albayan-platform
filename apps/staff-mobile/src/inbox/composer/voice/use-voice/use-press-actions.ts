import { isRecording, keptTake, onRelease } from '@/inbox/composer/voice/voice-machine';
import type { StartSteps, TakeActions, VoiceCtx } from './use-voice.types';

/** The mic gestures: press, lift, lock, cancel and the send button. */
export function usePressActions(c: VoiceCtx, a: TakeActions, step: StartSteps) {
  /** The press (locked = a screen reader's tap): permission, then record. */
  const press = async (locked: boolean) => {
    if (c.nowRef.current.kind !== 'idle' || c.busy) return;
    c.downRef.current = !locked;
    c.abortedRef.current = false;
    c.setNote(null);
    c.go({ type: 'arm' });
    const result = await c.rec.start();
    if (result !== 'recording') {
      step.refused(result);
      return;
    }
    if (step.liftedEarly(locked)) await step.drop();
    else step.goLive(locked);
  };
  const release = async () => {
    c.downRef.current = false;
    c.settle();
    if (c.keepingRef.current) return;
    const action = onRelease(c.nowRef.current, Date.now() - c.startedAtRef.current);
    if (action === 'too_short') {
      await a.discard(false);
      c.setNote('hint');
    }
    if (action === 'send') await a.stopAndSend();
  };
  /** A locked recording stops first; a kept or failed one is resent with the same id. */
  const finish = async () => {
    const kept = keptTake(c.nowRef.current);
    if (kept) return a.send(kept);
    if (c.nowRef.current.kind === 'locked') await a.stopAndSend();
  };
  const lock = () => {
    c.settle();
    c.go({ type: 'lock' });
  };
  /** A move's verdict may only cancel a live recording once. */
  const recording = () => isRecording(c.nowRef.current);
  return { press, release, finish, lock, recording, cancel: () => a.discard(true) };
}
