import type { RoomContext } from '@ab/web-kit/classroom/flow/room-kit';
import type { AppSide } from '@ab/catalog';
import type { ClosingKind } from '@ab/web-kit/classroom/closing/closing-kinds';

/** The page's own rejoin: under way, or refused (its words). */
export interface RejoinState {
  busy: boolean;
  note: string | null;
}

/** A room ended for everyone: its reopen window (the server's) and who may reopen it. */
export interface EndedRoom {
  reopenUntil: string | null;
  /** The lesson whose reopened card is awaited over Realtime; null: none. */
  lessonId: string | null;
  /** The lesson's teacher or an admin; null for anyone else. */
  reopen: (() => Promise<unknown>) | null;
}

export interface RoomClosingProps {
  kind: ClosingKind;
  /** Staff keep their plain left screen (closing-kinds.ts). */
  variant: AppSide;
  /** A failed connect's own words. */
  failure: string | null;
  context: RoomContext | null;
  /** Joining again takes a page reload (a call SDK that did not load): the button says so. */
  reload?: boolean;
  onRejoin?: (() => void) | undefined;
  /** Back to the page that opened the room, never a dead end. */
  onBack?: (() => void) | undefined;
  rejoin?: RejoinState | undefined;
  /** kind final: the ended screen offers reopen or retry while the lesson time runs. */
  ended?: EndedRoom | undefined;
}
