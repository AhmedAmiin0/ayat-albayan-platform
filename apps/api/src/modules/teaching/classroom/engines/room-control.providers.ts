import type { Provider } from '@nestjs/common';
import { AgoraList, AgoraListRepo } from './agora-list';
import { AgoraRoomControl } from './room-control.agora.adapter';
import { LivekitRoomControl } from './room-control.livekit.adapter';
import { RoomControlRegistry } from './room-control.registry';

export const ROOM_CONTROL_PROVIDERS: Provider[] = [
  ...[AgoraListRepo, AgoraList, AgoraRoomControl, LivekitRoomControl, RoomControlRegistry],
];
