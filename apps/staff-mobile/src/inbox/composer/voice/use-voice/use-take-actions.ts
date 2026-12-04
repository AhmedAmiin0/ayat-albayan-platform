import { t } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { fileError } from '@/inbox/composer/send-file';
import { isRecording, type Take, type VoiceState } from '@/inbox/composer/voice/voice-machine';
import { say } from './say';
import type { TakeActions, VoiceCtx } from './use-voice.types';

/** Stopping, keeping, sending and discarding a take. */
export function useTakeActions(c: VoiceCtx): TakeActions {
  /** Stop and keep (the touch was taken, the app left, 10 minutes, a call, a note played). */
  const keep = async () => {
    if (c.nowRef.current.kind === 'arming') c.abortedRef.current = true; // press() never goes live then
    if (!isRecording(c.nowRef.current) || c.keepingRef.current) return;
    c.keepingRef.current = true; // a lift during the stop must not send it
    const done = await c.rec.stop();
    c.keepingRef.current = false;
    c.go(done ? { type: 'keep', take: { ...done, id: requestId() } } : { type: 'reset' });
  };
  const send = async (take: Take) => {
    if (c.nowRef.current.kind === 'sending') return;
    // While another send of this chat is under way, the recording waits in the bar, never lost.
    c.go({ type: c.busy ? 'keep' : 'send', take });
    if ((c.nowRef.current as VoiceState).kind !== 'sending') return; // kept, cancelled or deleted
    c.onError(null);
    try {
      await c.sender.sendTake(take);
      c.go({ type: 'sent' });
      say(t.inbox.composer.voice.sent);
    } catch (e) {
      c.go({ type: 'fail' });
      c.onError(fileError(e));
      say(t.inbox.composer.voice.failed);
    }
  };
  /** Stop, then send it as a new take (its own request id). */
  const stopAndSend = async () => {
    const done = await c.rec.stop();
    if (done) await send({ ...done, id: requestId() });
    else c.go({ type: 'reset' });
  };
  /** Stop and discard; `spoken` says it aloud (a slide to cancel, the bin). */
  const discard = async (spoken: boolean) => {
    if (c.nowRef.current.kind === 'sending') return;
    c.go({ type: 'reset' }); // first: a lift or move during the stop sees nothing to send or cancel
    await c.rec.stop();
    if (spoken) say(t.inbox.composer.voice.cancelled);
  };
  return { keep, send, stopAndSend, discard };
}
