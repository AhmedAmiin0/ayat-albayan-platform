import type { RoomBoard } from '@ab/client-core/board';
import type { RoomPresence } from '@ab/schedule';
import type { RoomTile } from '../../model/room-types';
import type { RoomBookPerm } from '../host-types';
import type { useHostPanel } from '../use-host-panel';
import type { RoomVideo } from '../../video';

type Panel = ReturnType<typeof useHostPanel>;

export interface PersonRowProps {
  person: RoomTile;
  panel: Pick<Panel, 'canMute' | 'canKick' | 'mute' | 'askKick'>;
  presence: readonly RoomPresence[];
  bookPerm?: RoomBookPerm | null | undefined;
  video?: RoomVideo | undefined;
  /** More than one family seat in the room. */
  group?: boolean;
  board?: RoomBoard | null | undefined;
}
