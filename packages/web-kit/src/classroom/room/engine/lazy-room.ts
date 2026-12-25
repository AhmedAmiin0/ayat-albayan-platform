import {
  EMPTY_SNAPSHOT,
  type DataPacketIn,
  type ModeratedEvent,
  type RoomClient,
  type RoomPresence,
  type RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import { channel } from './channel';
import { ENGINE_LOAD, refused } from './engine-fault';
import type { LoadRoomEngine } from './engine.types';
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
export function lazyRoom(load: LoadRoomEngine, limitMs = ENGINE_LOAD_MS): RoomClient {
  const snaps = channel<RoomSnapshot>();
  const data = channel<DataPacketIn>();
  const moderated = channel<ModeratedEvent>();
  const presence = channel<RoomPresence>();
  let held = EMPTY_SNAPSHOT;
  let client: RoomClient | null = null;

  const open = async (): Promise<RoomClient> => {
    const make = await inTime(load(), limitMs).catch(unloadable);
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
  // A tap whose engine never opens is dropped, since connect() already reports why.
  const run = (job: (c: RoomClient) => Promise<void>): Promise<void> =>
    client ? job(client) : opening.then(job, () => undefined);

  const endUnopened = () => {
    held = { ...EMPTY_SNAPSHOT, status: 'ended' };
    snaps.emit(held);
  };

  return {
    connect: (...args) => opening.then((c) => c.connect(...args)),
    whenOpen: (job) => void opening.then(job, () => undefined),
    disconnect: () => {
      if (client) client.disconnect();
      else endUnopened();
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
    sendControl: (message) => run((c) => c.sendControl(message)),
    setBoardTrack: (track) => run((c) => c.setBoardTrack(track)),
    onModerated: moderated.on,
    participants: () => client?.participants() ?? [],
    onPresence: presence.on,
  };
}
