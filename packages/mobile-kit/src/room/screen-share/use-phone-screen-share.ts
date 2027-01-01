import type { RoomTile } from '../model/room-types';
import type { RoomScreenShare, ScreenShareInput } from './screen-share.types';
import { useAskAgain } from './use-ask-again';
import { useOwnShare } from './use-own-share';
import { useShareAsks } from './use-share-asks';
import { useShareGrants } from './use-share-grants';
import { useStopRevokedShare } from './use-stop-revoked';

const isMe = (x: RoomTile): boolean => x.local;

/** The switch on, our own classroom (not a Meet lesson), and connected. */
const isOn = ({ options, join, snap }: ScreenShareInput): boolean =>
  options.enabled && !join.meet && snap.status === 'connected';

/** The phone room's screen share: one's own screen, and the teacher's grants (docs/78 Part 3). */
export function usePhoneScreenShare(input: ScreenShareInput): RoomScreenShare {
  const me = input.snap.tiles.find(isMe)?.identity ?? '';
  const enabled = isOn(input);
  const asks = useShareAsks(input.client, me, enabled);
  useAskAgain(asks, input.snap.tiles);
  useStopRevokedShare(input);
  return {
    own: useOwnShare({ input, asks, enabled }),
    grants: useShareGrants({ input, asks, enabled }),
  };
}
