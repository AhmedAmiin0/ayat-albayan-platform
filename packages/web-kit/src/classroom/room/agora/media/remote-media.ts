import { RemoteStreamFallbackType, type IAgoraRTCRemoteUser } from 'agora-rtc-sdk-ng/esm';
import type { RemoteOptions } from './media.types';

/** On a weak network, the small picture instead of none. */
const { LOW_STREAM } = RemoteStreamFallbackType;

/** Takes in every sound and picture of the others, and plays the sound. */
export function watchRemote({ client, isMine, showed, changed }: RemoteOptions): void {
  const TAKE: Readonly<Record<string, (user: IAgoraRTCRemoteUser) => Promise<void>>> = {
    audio: async (user) => (await client.subscribe(user, 'audio')).play(),
    video: async (user) => {
      showed(Number(user.uid));
      const track = await client.subscribe(user, 'video');
      track.on('track-updated', changed);
      await client.setStreamFallbackOption(user.uid, LOW_STREAM);
    },
  };
  client.on('user-published', (user, mediaType) => {
    if (isMine(Number(user.uid))) return;
    // Taken back before we had it: the next «published» brings it again.
    void TAKE[mediaType]?.(user)
      .catch(() => undefined)
      .then(changed);
  });
  client.on('user-unpublished', changed);
}
