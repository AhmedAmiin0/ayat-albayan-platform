import { t } from '@ab/mobile-kit';
import { say } from './say';
import type { StartSteps, VoiceCtx } from './use-voice.types';

/** The steps of a press once the recorder answers: refused, dropped early, or live. */
export function useStartSteps(c: VoiceCtx): StartSteps {
  /** Read after an await: a lift during it may have set the flag. */
  const isAborted = () => c.abortedRef.current;
  return {
    refused: (result: string) => {
      c.go({ type: 'reset' });
      if (result === 'blocked') c.setNote('blocked');
    },
    // Lifted while the recorder was getting ready (a tap), or the touch was taken, the app left or
    // a call started (keep): never a live recording that a later tap on the mic would send.
    liftedEarly: (locked: boolean) => isAborted() || (!locked && !c.downRef.current),
    drop: async () => {
      await c.rec.stop();
      c.go({ type: 'reset' });
      if (!isAborted()) c.setNote('hint');
    },
    goLive: (locked: boolean) => {
      c.startedAtRef.current = Date.now();
      c.go({ type: 'recording', locked });
      say(locked ? t.inbox.composer.voice.locked : t.inbox.composer.voice.started);
    },
  };
}
