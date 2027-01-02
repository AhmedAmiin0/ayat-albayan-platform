import type { ReactNode } from 'react';
import type { AudioOutput } from '../../model/audio-output';
import type { CamOff, MicOff } from '../../model/mic';
import type { RoomPlatform, RoomSnapshot } from '../../model/room-types';
import type { RoomBooks } from '../../books';
import type { PhoneBoard } from '../../board';
import type { RoomMushaf } from '../../mushaf';
import type { RoomScreenShare } from '../../screen-share';
import type { RoomVideo } from '../../video';
import type { RoomControlsActions } from '../RoomControls';

export interface LiveControls extends RoomControlsActions {
  output: AudioOutput | null;
  front: boolean;
  switchCamera: () => void;
  switching: boolean;
  /** The microphone was turned off by the teacher. */
  mutedByStaff: boolean;
  /** Why one's own microphone is off though it was asked for; null when all is well. */
  micOff: MicOff | null;
  turnMicOn: () => void;
  openMicSettings: () => void;
  closeMicNotice: () => void;
  /** The camera was turned off by the staff. */
  camByStaff: boolean;
  /** The camera may stay off, so its line can be put away. */
  closeStaffNotice: () => void;
  /** Why one's own camera is off though it was asked for; null when all is well. */
  camOff: CamOff | null;
  turnCamOn: () => void;
  openCamSettings: () => void;
  closeCamNotice: () => void;
}

export interface RoomLiveProps {
  snap: RoomSnapshot;
  Video: RoomPlatform['Video'];
  controls: LiveControls;
  /** Null means no chat control. */
  chatUnread: number | null;
  /** The panel over the foot: the participants, the leave question, the chat notice. */
  sheet: ReactNode;
  mushaf: RoomMushaf;
  books: RoomBooks;
  /** The watch-together video takes the stage over the cameras while it plays. */
  video?: RoomVideo | undefined;
  board: PhoneBoard;
  /** One's phone screen, and the teacher's answers to screen requests (docs/78 Part 3). */
  screen: RoomScreenShare;
  /**
   * The app's ring buttons for whoever is not in yet, docked over the controls (docs/79 §3); the
   * server hides each one once its callee is in. Absent: none (the family room).
   */
  ring?: ReactNode;
}
