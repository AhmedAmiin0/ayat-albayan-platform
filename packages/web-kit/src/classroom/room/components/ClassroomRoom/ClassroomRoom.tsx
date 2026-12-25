import type { RoomJoinResult } from '@ab/schedule';
import { closingOf, endedRoomOf } from '@ab/web-kit/classroom/closing/closing-kinds';
import { MovedRoom } from '@ab/web-kit/classroom/closing/MovedRoom';
import { RoomClosing, type RejoinState } from '@ab/web-kit/classroom/closing/RoomClosing';
import { useCarryMedia } from '@ab/web-kit/classroom/entry/carried-media';
import { DeviceCheck } from '@ab/web-kit/classroom/entry/DeviceCheck';
import { useRoomEntry } from '@ab/web-kit/classroom/entry/use-room-entry';
import {
  roomKit,
  type RoomChatSlot,
  type RoomContext,
  type RoomKit,
} from '@ab/web-kit/classroom/flow/room-kit';
import type { AppSide as RoomVariant } from '@ab/catalog';
import type { InAppSlot } from '@ab/web-kit/classroom/flow/InAppNotice';
import { openRoomEngine } from '@ab/web-kit/classroom/room/engine';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room';
import { LiveRoom } from '@ab/web-kit/classroom/room/components/LiveRoom';
import type { MediaChoice, RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import type { BookRoomOptions } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import type { MushafRoomOptions } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
import type { VideoRoomOptions } from '@ab/web-kit/classroom/room/video/room-video.types';
import { useForgetEndedMushaf } from '@ab/web-kit/classroom/room/mushaf/room/use-forget-ended-mushaf';

export interface ClassroomRoomProps {
  join: RoomJoinResult;
  /** Test seam: a fake client instead of livekit-client. */
  make?: (join: RoomJoinResult) => RoomClient;
  /** After leaving, the parent asks for a fresh token to rejoin. */
  onRejoin?: () => void;
  /** The room moved to another engine: the page joins again by itself; `onRejoin` by default. */
  onMoved?: (() => void) | undefined;
  /** Staff (default) or the family portal: the family's extras (room-variant.ts). */
  variant?: RoomVariant;
  /** The lesson as the page knows it: the top line, the waiting note, who is inside. */
  context?: RoomContext;
  chat?: RoomChatSlot | null;
  /** Back to the page from the device check and closing screens. */
  onBack?: () => void;
  /** The parent's rejoin state; 410 lesson_ended ends it, reopenable until reopenUntil. */
  rejoin?: RejoinState & { endedForAll: boolean; reopenUntil?: string | null };
  /** The shared mushaf page (docs/73): the admin switch and the teacher's save to the report. */
  mushaf?: MushafRoomOptions;
  /** The lesson's books (docs/74): the admin switch, the lesson, upload and the save. */
  books?: BookRoomOptions;
  /** The watch-together video (docs/78): the admin switch shows «Video by link». */
  video?: VideoRoomOptions;
  /** Staff pages: offer Chrome or the link inside WhatsApp's and similar in-app browsers. */
  inApp?: InAppSlot;
}

interface CallProps extends ClassroomRoomProps {
  kit: RoomKit;
  /** The device check's choice, or what a room that moved had on; none: the client starts both. */
  media: MediaChoice | undefined;
}

type Rejoin = NonNullable<ClassroomRoomProps['rejoin']>;

/** A page that asked for no new join yet. */
const NOT_ASKED: Rejoin = { busy: false, note: null, endedForAll: false };

const wasRefused = ({ endedForAll, note }: Rejoin): boolean => endedForAll || note !== null;

/** Offline, a reload would swap the app for the browser's error page. */
const reloadOr = (rejoin?: () => void) => () =>
  navigator.onLine ? window.location.reload() : rejoin?.();

/** Connected (or connecting) with the chosen devices, until a closing screen takes over. */
function Call({ join, make = openRoomEngine, kit, media, ...page }: CallProps) {
  const { onRejoin, onMoved, onBack, rejoin = NOT_ASKED } = page;
  const room = useRoom(join, make, media);
  const { snap, mediaTried } = room;
  const { status } = snap;
  useCarryMedia({ room: join.room, snap, media, mediaTried });
  useForgetEndedMushaf({ status, room: join.room, options: kit.mushaf, books: kit.books });
  const { endedForAll, reopenUntil } = rejoin;
  const kind = closingOf({ status, failure: room.failure, endedForAll });
  if (kind === null) return <LiveRoom room={room} join={join} kit={kit} />;
  const closing = (
    <RoomClosing
      kind={kind}
      variant={kit.variant}
      failure={kind === 'failed' ? room.failure : null}
      context={kit.context}
      onRejoin={room.reload ? reloadOr(onRejoin) : onRejoin}
      onBack={onBack}
      rejoin={rejoin}
      ended={endedRoomOf(join.room, reopenUntil)}
    />
  );
  if (status !== 'moved') return closing;
  return (
    <MovedRoom follow={onMoved ?? onRejoin} refused={wasRefused(rejoin)}>
      {closing}
    </MovedRoom>
  );
}

/** A removed person gets no rejoin since the API refuses it anyway. */
export function ClassroomRoom(props: ClassroomRoomProps) {
  const kit = roomKit(props);
  const entry = useRoomEntry(props.join.room, kit.features.deviceCheck);
  if (entry.media === null) {
    const { join, onBack } = props;
    return <DeviceCheck join={join} context={kit.context} onJoin={entry.choose} onBack={onBack} />;
  }
  return <Call {...props} kit={kit} media={entry.media} />;
}
