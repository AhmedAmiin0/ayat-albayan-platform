import type {
  MarkedWord,
  MushafFilesPort,
  MushafFontPort,
  MushafStorage,
  MushafStore,
} from '@ab/client-core/mushaf';
import type { RoomJoinResult } from '@ab/schedule';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

/** The parts of the room a shared page's data channel uses. */
export type DataRoom = Pick<RoomController, 'sendData' | 'onData' | 'participants' | 'onPresence'>;

/** A student of the lesson, as the save picks whose report gets the marks. */
export interface MarksStudent {
  id: string;
  name: string;
}

export interface SaveMarksInput {
  marks: MarkedWord[];
  studentId: string;
}

/** The lesson teacher's save of the room's marks to one student's lesson report. */
export type SaveMarks = (input: SaveMarksInput) => Promise<unknown>;

/** What the page that opened the room says about the shared mushaf page. */
export interface MushafRoomOptions {
  /** settings.classroom_mushaf_enabled: off hides the share button everywhere. */
  enabled: boolean;
  /** The save to the report; absent: no save button (a meeting, an admin's visit). */
  onSaveMarks?: SaveMarks | undefined;
  /** The lesson's students: a group lesson asks which one's report gets the marks. */
  students?: readonly MarksStudent[] | undefined;
  /** Test seams: the page files and the font (the web host's by default). */
  files?: MushafFilesPort | undefined;
  font?: MushafFontPort | undefined;
  /** Where a leader keeps the page across a reload (this browser's localStorage by default). */
  storage?: MushafStorage | undefined;
}

/** The room's shared page for this viewer. */
export interface RoomMushaf {
  mushaf: MushafStore;
  /** Shared and this viewer is known in the room: the stage shows the page. */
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

export interface RoomMushafInput {
  room: RoomController;
  join: Pick<RoomJoinResult, 'role' | 'meet' | 'room'>;
  options: MushafRoomOptions;
}
