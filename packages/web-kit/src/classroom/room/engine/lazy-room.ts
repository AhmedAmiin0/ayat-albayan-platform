import type {
  DataPacketIn,
  MediaFailure,
  ModeratedEvent,
  RoomClient,
  RoomPresence,
  RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import { channel } from './channel';
import { ENGINE_LOAD, refused } from './engine-fault';
import type { LoadRoomEngine } from './engine.types';
import { heldCall } from './held-call';
import { inTime } from './in-time';

/** The download's own limit: the server's deadline (CONNECT_TIMEOUT_MS) starts after it. */
export const ENGINE_LOAD_MS = 14_000;

const unloadable = (cause: unknown): never => {
  throw refused(ENGINE_LOAD, cause);
};

/**
 * A room whose SDK is fetched when the room opens. Until it is here the room reads as still
 * connecting; a download that fails or stalls fails the join with the reason ENGINE_LOAD.
 */
export function lazyRoom(load: LoadRoomEngine): RoomClient {
  const snaps = channel<RoomSnapshot>();
  const data = channel<DataPacketIn>();
  const moderated = channel<ModeratedEvent>();
  const presence = channel<RoomPresence>();
  const failed = channel<MediaFailure>();
  const lost = channel<MediaFailure>();
  const held = heldCall(snaps.emit);
  let client: RoomClient | null = null;

  const open = async (): Promise<RoomClient> => {
    const make = await inTime(load(), ENGINE_LOAD_MS).catch(unloadable);
    if (held.snapshot().status === 'ended') throw refused('Cancelled');
    client = make();
    client.subscribe(snaps.emit);
    // From here a toggle reads the engine's state, so the buttons must show the same one.
    snaps.emit(client.snapshot());
    client.onData(data.emit);
    client.onModerated(moderated.emit);
    client.onPresence(presence.emit);
    client.onFailed(failed.emit);
    client.onLost(lost.emit);
    return client;
  };
  const opening = open();
  // Straight to an open engine: browsers allow screen share and sound only in the tap's own tick.
  // A tap whose engine never opens is dropped, since connect() already reports why.
  const run = (job: (c: RoomClient) => Promise<void>): Promise<void> =>
    client ? job(client) : opening.then(job, () => undefined);

  return {
    connect: (url, token, media) => opening.then((c) => c.connect(url, token, held.media(media))),
    whenOpen: (job) => void opening.then(job, () => undefined),
    disconnect: () => (client ?? held).disconnect(),
    snapshot: () => (client ?? held).snapshot(),
    subscribe: snaps.on,
    setMic: (on) => (client ?? held).setMic(on),
    setCamera: (on) => (client ?? held).setCamera(on),
    turnCamera: () => run((c) => c.turnCamera()),
    setShare: (on) => run((c) => c.setShare(on)),
    startAudio: () => run((c) => c.startAudio()),
    attachVideo: (key, el) => client?.attachVideo(key, el) ?? (() => undefined),
    sendData: (bytes, opts) => run((c) => c.sendData(bytes, opts)),
    onData: data.on,
    setBoardTrack: (track) => run((c) => c.setBoardTrack(track)),
    onModerated: moderated.on,
    participants: () => client?.participants() ?? [],
    onPresence: presence.on,
    onFailed: failed.on,
    onLost: lost.on,
  };
}
