import { LiveSheet } from '../../../live/LiveSheet';
import { RoomLive } from '../../../live/RoomLive';
import type { LiveProps } from './Live.types';
import { liveControls } from './live.helpers';

export function Live({ screen, platform }: LiveProps) {
  return (
    <RoomLive
      snap={screen.session.snap}
      Video={platform.Video}
      controls={liveControls(screen)}
      chatUnread={screen.chat ? screen.chat.unread : null}
      mushaf={screen.mushaf}
      books={screen.books}
      board={screen.board}
      sheet={
        <LiveSheet
          which={screen.sheet}
          panel={screen.panel}
          onClose={screen.closeSheet}
          onLeave={screen.leave}
          presence={screen.presence}
          onBrowser={screen.browser}
          bookPerm={screen.bookPerm}
          board={screen.board.canOpen ? screen.board.board : null}
        />
      }
    />
  );
}
