import { createPortal } from 'react-dom';
import { holdRoomOpen } from '@ab/web-kit/boot/maintenance';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './RoomOverlay.types';
import { useRoomOverlay } from './use-room-overlay';

/** One modal surface for every card that joins; never a dead end. */
export function RoomOverlay({ join, onRejoin, joinAgain, about }: Props) {
  const { entry, context, chat, books, video } = useRoomOverlay({ join, joinAgain, about });
  return createPortal(
    <div
      ref={holdRoomOpen}
      role="dialog"
      aria-modal="true"
      aria-label={t.portal.roomTitle}
      className="fixed inset-0 z-50 animate-fade-in overflow-auto bg-page"
    >
      <ClassroomRoom
        key={entry.join.token}
        join={entry.join}
        variant="family"
        chat={chat}
        video={video}
        onRejoin={entry.rejoin ?? onRejoin}
        onMoved={entry.follow}
        onBack={onRejoin}
        rejoin={entry.state}
        books={books}
        {...(context && { context })}
      />
    </div>,
    document.body,
  );
}
