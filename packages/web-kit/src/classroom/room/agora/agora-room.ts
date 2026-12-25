import {
  BOTH_ON,
  EMPTY_SNAPSHOT,
  type DataPacketIn,
  type ModeratedEvent,
  type RoomClient,
  type RoomPresence,
  type RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import { channel } from '@ab/web-kit/classroom/room/engine';
import { callSnapshot, joinCall, openCall, picturesOf } from './call';
import { showIn } from './media';
import { seatApi, type AgoraSeat, type SeatApi } from './seat';

/** A room on Agora behind the RoomClient interface, feature for feature with LiveKit's. */
export function createAgoraRoom(
  seat: AgoraSeat,
  api: SeatApi = seatApi(seat.agora.pass),
): RoomClient {
  const snaps = channel<RoomSnapshot>();
  const data = channel<DataPacketIn>();
  const presence = channel<RoomPresence>();
  const moderated = channel<ModeratedEvent>();
  let last = EMPTY_SNAPSHOT;
  const changed = () => {
    last = callSnapshot(call, seat);
    snaps.emit(last);
  };
  const call = openCall(
    { seat, api, changed },
    { data: data.emit, presence: presence.emit, moderated: moderated.emit },
  );
  const { life, media, share, sound, wire, control, roster } = call;

  return {
    // The seat holds everything but the token: there is no address to connect to.
    connect: (_url, token, choice = BOTH_ON) => joinCall(call, { seat, token, media: choice }),
    disconnect: life.left,
    snapshot: () => last,
    subscribe: snaps.on,
    setMic: (on) => media.mic.set(on),
    setCamera: (on) => media.camera.set(on),
    setShare: share.setScreen,
    setBoardTrack: share.setBoard,
    startAudio: sound.play,
    attachVideo: (key, el) => showIn(el, picturesOf(call, seat.agora.identity).get(key)),
    // A guardian's token carries no data: like LiveKit's server, nothing is sent and no error.
    sendData: (bytes, opts) =>
      seat.role === 'guardian' ? Promise.resolve() : wire.send(bytes, opts),
    onData: data.on,
    sendControl: control.send,
    onModerated: moderated.on,
    participants: roster.senders,
    onPresence: presence.on,
  };
}
