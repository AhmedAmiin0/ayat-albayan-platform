import { dropsChat } from '@ab/schedule';
import { useState } from 'react';
import { channel } from '@ab/web-kit/classroom/room/engine/channel';
import type {
  DataPacketIn,
  ModeratedEvent,
  RoomClient,
  RoomPresence,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomWires, WiresInput } from './use-room-wires.types';

const lines = () => ({
  data: channel<DataPacketIn>(),
  moderated: channel<ModeratedEvent>(),
  presence: channel<RoomPresence>(),
});

/** What a room tells its listeners: kept here, so the client of a second try finds them too. */
export function useRoomWires({ chat, onLost, onSnap }: WiresInput): RoomWires {
  const [{ data, moderated, presence }] = useState(lines);
  const wire = (client: RoomClient) => {
    const offs = [
      client.onData((packet) => {
        if (!dropsChat(chat, packet.topic)) data.emit(packet);
      }),
      client.onModerated(moderated.emit),
      client.onPresence(presence.emit),
      client.onLost(onLost),
      client.subscribe(onSnap),
    ];
    return () => offs.forEach((off) => off());
  };
  return { wire, onData: data.on, onModerated: moderated.on, onPresence: presence.on };
}
