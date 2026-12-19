import { LiveSheet } from '../../../live/LiveSheet';
import { RoomLive } from '../../../live/RoomLive';
import type { LiveProps } from './Live.types';
import { liveControls } from './live.helpers';

export function Live({ screen, platform, ring }: LiveProps) {
  return (
    <RoomLive
      snap={screen.session.snap}
      Video={platform.Video}
      controls={liveControls(screen)}
      chatUnread={screen.chat ? screen.chat.unread : null}
      mushaf={screen.mushaf}
      books={screen.books}
      video={screen.video}
      board={screen.board}
      screen={screen.screen}
      sheet={
        <LiveSheet
          which={screen.sheet}
          panel={screen.panel}
          onClose={screen.closeSheet}
          onLeave={screen.leave}
          presence={screen.presence}
          onBrowser={screen.browser}
          bookPerm={screen.bookPerm}
          video={screen.video}
          board={screen.board.canOpen ? screen.board.board : null}
          ring={ring}
        />
      }
    />
  );
}
