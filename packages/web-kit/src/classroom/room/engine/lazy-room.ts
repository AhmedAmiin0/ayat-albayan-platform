import {
  EMPTY_SNAPSHOT,
  type DataPacketIn,
  type ModeratedEvent,
  type RoomClient,
  type RoomPresence,
  type RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import { channel } from './channel';
import type { LoadRoomEngine } from './engine.types';

/** `reasonName` as livekit's ConnectionError carries it: the trace line keeps it. */
const refused = (reasonName: string, cause?: unknown): Error =>
  Object.assign(new Error(reasonName, { cause }), { reasonName });

const unloadable = (cause: unknown): never => {
  throw refused('EngineLoad', cause);
};

/**
 * A room whose SDK is fetched when the room opens. Until it is here the room reads as still
 * connecting, so the join's own deadline and retry cover a slow or failed download too.
 */
export function lazyRoom(load: LoadRoomEngine): RoomClient {
  const snaps = channel<RoomSnapshot>();
  const data = channel<DataPacketIn>();
  const moderated = channel<ModeratedEvent>();
  const presence = channel<RoomPresence>();
  let held = EMPTY_SNAPSHOT;
  let client: RoomClient | null = null;

  const open = async (): Promise<RoomClient> => {
    const make = await load().catch(unloadable);
    if (held.status === 'ended') throw refused('Cancelled');
    client = make();
    client.subscribe(snaps.emit);
    client.onData(data.emit);
    client.onModerated(moderated.emit);
    client.onPresence(presence.emit);
    return client;
  };
  const opening = open();
  // Straight to an open engine: browsers allow screen share and sound only in the tap's own tick.
  const run = <T>(job: (c: RoomClient) => Promise<T>): Promise<T> =>
    client ? job(client) : opening.then(job);

  return {
    connect: (...args) => run((c) => c.connect(...args)),
    disconnect: () => {
      if (client) return client.disconnect();
      held = { ...EMPTY_SNAPSHOT, status: 'ended' };
      snaps.emit(held);
    },
    snapshot: () => client?.snapshot() ?? held,
    subscribe: snaps.on,
    setMic: (on) => run((c) => c.setMic(on)),
    setCamera: (on) => run((c) => c.setCamera(on)),
    setShare: (on) => run((c) => c.setShare(on)),
    startAudio: () => run((c) => c.startAudio()),
    attachVideo: (key, el) => client?.attachVideo(key, el) ?? (() => undefined),
    sendData: (bytes, opts) => run((c) => c.sendData(bytes, opts)),
    onData: data.on,
    setBoardTrack: (track) => run((c) => c.setBoardTrack(track)),
    onModerated: moderated.on,
    participants: () => client?.participants() ?? [],
    onPresence: presence.on,
  };
}
