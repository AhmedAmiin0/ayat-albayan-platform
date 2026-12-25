import type { IAgoraRTCClient } from 'agora-rtc-sdk-ng/esm';

/** Agora's own line between a voice and a quiet room, out of 100. */
const SPEAKING_OVER = 60;

/** Who speaks now, by uid; `changed` only when that is someone else. */
export function watchSpeakers(client: IAgoraRTCClient, changed: () => void) {
  let speaking: ReadonlySet<number> = new Set();
  client.on('volume-indicator', (volumes) => {
    const loud = volumes.filter(({ level }) => level > SPEAKING_OVER);
    const next = new Set(loud.map(({ uid }) => Number(uid)));
    const same = next.size === speaking.size && [...next].every((uid) => speaking.has(uid));
    speaking = next;
    if (!same) changed();
  });
  return (uid: number): boolean => speaking.has(uid);
}
