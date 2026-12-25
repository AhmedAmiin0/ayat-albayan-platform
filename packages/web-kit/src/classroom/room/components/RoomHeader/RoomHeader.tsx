import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RecIndicator } from '@ab/web-kit/classroom/recordings/RecIndicator';
import { peopleWords } from '@ab/web-kit/classroom/flow/people-words';
import type { RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';

/** Reconnecting shows in the ReconnectStrip below. */
export function RoomHeader({ snap }: { snap: RoomSnapshot }) {
  const words = peopleWords(snap);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {snap.status === 'connecting' && (
        <p role="status" className="text-sm text-ink-2">
          {t.classroom.joining}
        </p>
      )}
      {words && (
        <p role="status" className="text-xs text-ink-2">
          {words}
        </p>
      )}
      {snap.isRecording && <RecIndicator />}
    </div>
  );
}
