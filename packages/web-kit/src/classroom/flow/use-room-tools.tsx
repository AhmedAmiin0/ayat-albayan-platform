import { useLastSharedWins } from '@ab/client-core/books';
import type { RoomJoinResult } from '@ab/schedule';
import { kickScope, recordingSourceOf } from '@ab/web-kit/classroom/api/moderation-api';
import { useBoard } from '@ab/web-kit/classroom/board/use-board';
import { KickButton } from '@ab/web-kit/classroom/kick/KickButton';
import { useKick, type KickController } from '@ab/web-kit/classroom/kick/use-kick';
import { muteFor } from '@ab/web-kit/classroom/mute/mute-api';
import { MuteButtons } from '@ab/web-kit/classroom/mute/MuteButtons';
import { useMute, type MuteController } from '@ab/web-kit/classroom/mute/use-mute';
import type { TileSlots } from '@ab/web-kit/classroom/room/components/ParticipantGrid';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import { grantShareFor } from '@ab/web-kit/classroom/share/share-api';
import { useShareRequests } from '@ab/web-kit/classroom/share/use-share-requests';
import type { BookRoomOptions } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import { useRoomBooks } from '@ab/web-kit/classroom/room/books/room/use-room-books';
import type { MushafRoomOptions } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
import { useRoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/use-room-mushaf';
import { useClassroomVideo } from '@ab/web-kit/classroom/room/video/use-classroom-video';
import type { VideoRoomOptions } from '@ab/web-kit/classroom/room/video/room-video.types';

/** Staff may act on this tile (mute its mic or camera, remove the person). */
const actsOn = (tile: TileView, kick: KickController, mute: MuteController): boolean =>
  kick.canKick(tile) || mute.canMute(tile, 'microphone') || mute.canMute(tile, 'camera');

/** What the page that opened the room passed for the shared pages. */
interface SharedOptions {
  mushaf: MushafRoomOptions;
  books: BookRoomOptions;
  video: VideoRoomOptions;
}

/** The room's tools by the join's role; a guest's tools only ask. */
export function useRoomTools(room: RoomController, join: RoomJoinResult, shared: SharedOptions) {
  const board = useBoard({ room, role: join.role });
  const kick = useKick({ ...kickScope(join.room), role: join.role });
  const share = useShareRequests({ room, role: join.role, grant: grantShareFor(join.room), board });
  const mute = useMute({ role: join.role, tiles: room.snap.tiles, call: muteFor(join.room) });
  const mushaf = useRoomMushaf({ room, join, options: shared.mushaf });
  const books = useRoomBooks({ room, join, options: shared.books });
  useLastSharedWins(books.store, mushaf.mushaf);
  const video = useClassroomVideo({ room, join, options: shared.video });
  const staffLead = join.role === 'teacher' || join.role === 'admin';
  const slots: TileSlots = {
    attach: room.attach,
    actionFor: (tile) =>
      actsOn(tile, kick, mute) && (
        <span className="flex gap-1">
          <MuteButtons tile={tile} mute={mute} />
          {kick.canKick(tile) && <KickButton tile={tile} onAsk={kick.ask} />}
        </span>
      ),
  };
  const recordingsFor = staffLead ? recordingSourceOf(join.room) : null;
  const staged = board.visible || mushaf.open || books.open || video.open;
  return { board, kick, share, mute, mushaf, books, video, staged, slots, recordingsFor };
}

export type RoomTools = ReturnType<typeof useRoomTools>;
