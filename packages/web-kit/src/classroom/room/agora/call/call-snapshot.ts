import type { RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';
import type { AgoraSeat } from '@ab/web-kit/classroom/room/agora/seat';
import {
  screenKey,
  snapshotOf,
  type OtherView,
  type OwnView,
} from '@ab/web-kit/classroom/room/agora/snapshot';
import type { Call } from './call.types';
import { picturesOf } from './pictures';

type VideoIds = (tileKey: string) => string;

function ownView(call: Call, { role, agora }: AgoraSeat, videoOf: VideoIds): OwnView {
  const share = call.share.shown();
  return {
    identity: agora.identity,
    role,
    person: call.directory.byUid(agora.uid),
    speaking: call.speaks(agora.uid),
    micOn: call.media.mic.isOn(),
    camera: videoOf(agora.identity),
    share: share && { kind: share.kind, video: share.video.id },
  };
}

function otherViews({ client, roster, speaks }: Call, videoOf: VideoIds): OtherView[] {
  const heard = new Set(client.remoteUsers.filter((u) => u.hasAudio).map((u) => Number(u.uid)));
  return roster.others().map(({ uid, person, identity }) => ({
    person,
    identity,
    speaking: speaks(uid),
    micOn: heard.has(uid),
    camera: videoOf(identity),
    screen: videoOf(screenKey(identity)),
  }));
}

/** The room as the page draws it, read from the call as it stands. */
export function callSnapshot(call: Call, seat: AgoraSeat): RoomSnapshot {
  const pictures = picturesOf(call, seat.agora.identity);
  const videoOf: VideoIds = (key) => pictures.get(key)?.id ?? '';
  const status = call.life.status();
  return {
    ...snapshotOf({
      me: ownView(call, seat, videoOf),
      others: otherViews(call, videoOf),
      canPlayAudio: call.sound.isAllowed(),
    }),
    status,
    signalled: status !== 'connecting',
  };
}
