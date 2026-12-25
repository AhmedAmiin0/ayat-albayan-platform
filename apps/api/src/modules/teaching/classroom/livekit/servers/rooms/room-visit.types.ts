import type { ClassroomSettingsValues } from '@/modules/teaching/classroom/classroom.settings';
import type {
  RoomAsk,
  RoomServerState,
} from '@/modules/teaching/classroom/livekit/servers/room-servers.types';

/** One join with what is stored about its room and the settings, read once. */
export interface RoomVisit extends RoomAsk {
  state: RoomServerState;
  settings: Pick<
    ClassroomSettingsValues,
    'classroom_server' | 'classroom_cloud_hours' | 'classroom_agora_hours'
  >;
  now: Date;
}
