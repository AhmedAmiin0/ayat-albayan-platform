import type {
  MarksStudent,
  MushafFilesPort,
  MushafFontPort,
  MushafStorage,
  MushafStore,
  SaveMarks,
} from '@ab/client-core/mushaf';
import type { JoinRole } from '@ab/schedule';
import type { RoomData } from '../../model/room-data.types';
import type { RoomSnapshot } from '../../model/room-types';

/** What the app that opened the room says about the shared mushaf page. */
export interface MushafRoomOptions {
  /** settings.classroom_mushaf_enabled: off hides the share button. */
  enabled: boolean;
  /** The save to the report; absent: no save button (the family app, an admin's visit). */
  onSaveMarks?: SaveMarks | undefined;
  /** The lesson's students: a group lesson asks which one's report gets the marks. */
  students?: readonly MarksStudent[] | undefined;
  /** Test seams: the page files, the font and the saved page (the family web host's by default). */
  files?: MushafFilesPort | undefined;
  font?: MushafFontPort | undefined;
  storage?: MushafStorage | undefined;
}

/** The room's shared page for this viewer. */
export interface RoomMushaf {
  mushaf: MushafStore;
  /** Shared and this viewer is known in the room: the page shows in place of the videos. */
  open: boolean;
  /** A leader, the switch on, our own classroom (not a Meet lesson). */
  canShare: boolean;
  /** An internal meeting: its texts name no lesson, teacher, student or report (docs/82). */
  meeting: boolean;
  onSaveMarks: SaveMarks | null;
  students: readonly MarksStudent[];
  files: MushafFilesPort;
  font: MushafFontPort;
}

export interface MushafJoin {
  role: JoinRole | null;
  /** The lesson is held on Google Meet: no shared page. */
  meet: boolean;
  /** An internal meeting, not a lesson. */
  meeting: boolean;
  /** One saved page per room. */
  key: string;
}

export interface RoomMushafInput {
  room: RoomData;
  snap: Pick<RoomSnapshot, 'status' | 'tiles'>;
  join: MushafJoin;
  options: MushafRoomOptions;
}
