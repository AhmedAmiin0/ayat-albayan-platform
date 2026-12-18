import type { ReactNode } from 'react';
import type { TileSlots } from '@ab/web-kit/classroom/room/components/ParticipantGrid';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { StageScreen } from '@ab/web-kit/classroom/stage/StageScreen';
import { BackToRoom } from './BackToRoom';
import { StageStrip } from './StageStrip';

interface Props extends TileSlots {
  /** The shared screen on the stage, or null when the board is there. */
  stage: TileView | null;
  board: ReactNode;
  strip: TileView[];
  /** The family's 160px strip tiles on every width (staff: 128px on phones, 160px from `sm`). */
  wideStrip?: boolean;
}

/**
 * A screen share or the board takes the largest area; the cameras line up in a slim strip that
 * can be hidden: under the stage on phones and narrow windows (scrolls sideways), beside it from
 * `lg` (scrolls down). A shared screen can be maximised to the whole viewport (StageScreen).
 */
export function RoomStage(props: Props) {
  const { stage, board, strip, attach, actionFor, enlarge, wideStrip = false } = props;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row">
      {/* The stage region is the one scroller: a shared mushaf page taller than the room scrolls
          here, while the board and a shared screen fill it exactly. */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <BackToRoom stage={stage} enlarge={enlarge} />
        {stage ? (
          <StageScreen screen={stage} strip={strip} attach={attach} actionFor={actionFor} />
        ) : (
          board
        )}
      </div>
      <StageStrip {...{ strip, attach, actionFor, enlarge, wideStrip }} />
    </div>
  );
}
