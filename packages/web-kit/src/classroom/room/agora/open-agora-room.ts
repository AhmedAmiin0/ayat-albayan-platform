import type { RoomJoinResult } from '@ab/schedule';
import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import { refused } from '@ab/web-kit/classroom/room/engine';
import { createAgoraRoom } from './agora-room';

/** The engine table's way in: it comes here only with a join that holds an Agora seat. */
export function openAgoraRoom({
  room,
  role,
  agora,
}: Pick<RoomJoinResult, 'room' | 'role' | 'agora'>): RoomClient {
  if (!agora) throw refused('NoAgoraSeat');
  return createAgoraRoom({ room, role, agora });
}
