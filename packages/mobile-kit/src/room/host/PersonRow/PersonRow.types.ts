import type { RoomBoard } from '@ab/client-core/board';
import type { RoomPresence } from '@ab/schedule';
import type { RoomTile } from '../../model/room-types';
import type { useHostPanel } from '../use-host-panel';

type Panel = ReturnType<typeof useHostPanel>;

export interface PersonRowProps {
  person: RoomTile;
  panel: Pick<Panel, 'canMute' | 'canKick' | 'mute' | 'askKick'>;
  presence: readonly RoomPresence[];
  board?: RoomBoard | null | undefined;
}
