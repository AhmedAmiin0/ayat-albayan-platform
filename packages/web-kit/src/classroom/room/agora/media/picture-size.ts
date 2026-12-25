import { RemoteStreamType, type UID } from 'agora-rtc-sdk-ng/esm';
import type { PictureOptions } from './media.types';

const { HIGH_STREAM, LOW_STREAM } = RemoteStreamType;

/**
 * Agora bills each person by the sum of the pixels they receive (docs/82 §7). So many cameras of
 * 640 × 480 stay in the class of one, and beside a shared screen in the class of the screen alone.
 */
const LARGE_AT_MOST = { alone: 3, besideScreen: 2 } as const;

/** Asks for every camera large, or small where that many large ones cost more; run it at will. */
export function sizePictures({ client, isCamera }: PictureOptions): () => void {
  /** What was asked for each; null: asked, but it may not hold. None: the SDK's own, large. */
  const asked = new Map<UID, RemoteStreamType | null>();
  const refused = new Set<UID>();

  const sizeOf = (uid: UID) => (asked.has(uid) ? asked.get(uid) : HIGH_STREAM);
  const ask = (uid: UID, size: RemoteStreamType) => {
    asked.set(uid, size);
    client.setRemoteVideoStreamType(uid, size).catch(() => refused.add(uid));
  };
  const doubt = (uid: UID) => void (asked.has(uid) && asked.set(uid, null));

  const fit = () => {
    const shown = client.remoteUsers.filter((user) => user.videoTrack).map(({ uid }) => uid);
    const cameras = shown.filter((uid) => isCamera(Number(uid)));
    [...asked.keys()].filter((uid) => !shown.includes(uid)).forEach(doubt);
    const most = LARGE_AT_MOST[cameras.length < shown.length ? 'besideScreen' : 'alone'];
    const size = cameras.length > most ? LOW_STREAM : HIGH_STREAM;
    cameras.filter((uid) => sizeOf(uid) !== size).forEach((uid) => ask(uid, size));
  };
  client.on('connection-state-change', (state) => {
    if (state !== 'CONNECTED') return;
    refused.forEach(doubt);
    refused.clear();
    fit();
  });
  return fit;
}
