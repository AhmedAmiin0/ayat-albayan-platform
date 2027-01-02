import type { LocalParticipant } from 'livekit-client';

/**
 * The phone's box that asks to share the screen, up until it is answered. LiveKit tells only once
 * the screen is sent too, which can take as long as the person stays in the app they chose to show.
 */
export function screenBox(me: LocalParticipant): () => Promise<unknown> | null {
  let box: Promise<unknown> | null = null;
  const ask = me.createScreenTracks.bind(me);
  Object.assign(me, {
    createScreenTracks: (...options: Parameters<typeof ask>) => {
      const answer = ask(...options).finally(() => {
        box = null;
      });
      box = answer;
      return answer;
    },
  });
  return () => box;
}
