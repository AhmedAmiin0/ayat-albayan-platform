import { RemoteStreamFallbackType, type IAgoraRTCRemoteUser } from 'agora-rtc-sdk-ng/esm';
import { reportWebError } from '@ab/web-kit/boot/web-errors';
import type { RemoteKind, RemoteOptions } from './media.types';
import { onceStored } from './once-stored';

/** On a weak network, the small picture instead of none. */
const { LOW_STREAM } = RemoteStreamFallbackType;

/** Agora says «published» once: a sound that failed then would stay silent for the whole lesson. */
const AGAIN_AFTER_MS = [1000, 2000, 4000];

const KINDS: readonly RemoteKind[] = ['audio', 'video'];

const MISSING: Readonly<Record<RemoteKind, (user: IAgoraRTCRemoteUser) => boolean>> = {
  audio: (user) => user.hasAudio && !user.audioTrack,
  video: (user) => user.hasVideo && !user.videoTrack,
};

/** Takes in every sound and picture of the others, and plays the sound. */
export function watchRemote({ client, isMine, showed, changed }: RemoteOptions): {
  stop: () => void;
} {
  const replaced = onceStored(changed);
  const TAKE: Readonly<Record<RemoteKind, (user: IAgoraRTCRemoteUser) => Promise<void>>> = {
    audio: async (user) => (await client.subscribe(user, 'audio')).play(),
    video: async (user) => {
      showed(Number(user.uid));
      const track = await client.subscribe(user, 'video');
      track.on('track-updated', replaced);
      await client.setStreamFallbackOption(user.uid, LOW_STREAM);
    },
  };
  const waiting = new Map<string, ReturnType<typeof setTimeout>>();
  const asking = new Set<string>();
  let stopped = false;

  const isMissing = (user: IAgoraRTCRemoteUser, kind: RemoteKind): boolean =>
    !stopped && client.remoteUsers.includes(user) && MISSING[kind](user);

  const take = async (user: IAgoraRTCRemoteUser, kind: RemoteKind, tries = AGAIN_AFTER_MS) => {
    const key = `${kind}-${user.uid}`;
    clearTimeout(waiting.get(key));
    if (asking.has(key)) return;
    asking.add(key);
    const failure = await TAKE[kind](user).catch((error: unknown) => ({ error }));
    asking.delete(key);
    changed();
    // Taken back before we had it: the next «published» brings it again.
    if (!failure || !isMissing(user, kind)) return;
    const [wait, ...later] = tries;
    if (wait === undefined) reportWebError(failure.error);
    else waiting.set(key, setTimeout(again, wait, user, kind, later));
  };
  const again = (...[user, kind, tries]: Parameters<typeof take>) => {
    if (isMissing(user, kind)) void take(user, kind, tries);
  };

  client.on('user-published', (user, mediaType) => {
    const kind = KINDS.find((known) => known === mediaType);
    if (kind && !isMine(Number(user.uid))) void take(user, kind);
  });
  client.on('user-unpublished', changed);
  client.on('connection-state-change', (state) => {
    const others = client.remoteUsers.filter(({ uid }) => !isMine(Number(uid)));
    if (state === 'CONNECTED') others.forEach((user) => KINDS.forEach((kind) => again(user, kind)));
  });
  return {
    stop: () => {
      stopped = true;
      waiting.forEach((timer) => clearTimeout(timer));
    },
  };
}
