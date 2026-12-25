import { screenKey } from '@ab/web-kit/classroom/room/agora/snapshot';
import type { Call } from './call.types';

type Picture = readonly [tileKey: string, track: MediaStreamTrack | undefined];

/** Every picture of the room now, by the key of its tile. */
export function picturesOf(
  { client, roster, media, share }: Pick<Call, 'client' | 'roster' | 'media' | 'share'>,
  me: string,
): ReadonlyMap<string, MediaStreamTrack> {
  const camera = media.camera.isOn() ? media.camera.track() : null;
  const shownBy = (uid: number) => {
    const user = client.remoteUsers.find((one) => Number(one.uid) === uid);
    return user?.hasVideo ? user.videoTrack?.getMediaStreamTrack() : undefined;
  };
  // A second client waits until the api said whether it carries a screen or a board.
  const screenOf = (uid: number | undefined) =>
    uid !== undefined && roster.isSettled(uid) ? shownBy(uid) : undefined;
  const all: Picture[] = [
    [me, camera?.getMediaStreamTrack()],
    [screenKey(me), share.shown()?.video],
    ...roster.others().flatMap(({ uid, identity, person }): Picture[] => [
      [identity, shownBy(uid)],
      [screenKey(identity), screenOf(person?.screen_uid)],
    ]),
  ];
  return new Map(all.flatMap(([key, track]) => (track ? [[key, track] as const] : [])));
}
