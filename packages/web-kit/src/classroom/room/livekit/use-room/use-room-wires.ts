import { dropsChat } from '@ab/schedule';
import { useState } from 'react';
import { channel } from '@ab/web-kit/classroom/room/engine/channel';
import type {
  DataPacketIn,
  RoomClient,
  RoomPresence,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomWires, WiresInput } from './use-room-wires.types';

const lines = () => ({
  data: channel<DataPacketIn>(),
  presence: channel<RoomPresence>(),
});

/** What a room tells its listeners: kept here, so the client of a second try finds them too. */
export function useRoomWires({
  chat,
  onModerated,
  onFailed,
  onLost,
  onSnap,
}: WiresInput): RoomWires {
  const [{ data, presence }] = useState(lines);
  const wire = (client: RoomClient) => {
    const offs = [
      client.onData((packet) => {
        if (!dropsChat(chat, packet.topic)) data.emit(packet);
      }),
      client.onModerated(onModerated),
      client.onPresence(presence.emit),
      client.onFailed(onFailed),
      client.onLost(onLost),
      client.subscribe(onSnap),
    ];
    return () => offs.forEach((off) => off());
  };
  return { wire, onData: data.on, onPresence: presence.on };
}
