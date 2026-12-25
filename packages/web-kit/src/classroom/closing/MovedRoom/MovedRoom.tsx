import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MovedRoomProps } from './MovedRoom.types';
import { useMovedRoom } from './use-moved-room';

/**
 * A room that moved to another engine (docs/81 §1): the page asks for one new join by itself,
 * which lands there, and shows the joining page meanwhile.
 */
export function MovedRoom({ follow, refused, children }: MovedRoomProps) {
  const { joining } = useMovedRoom({ follow, refused });
  if (!joining) return children;
  return (
    <main className="grid min-h-dvh place-items-center bg-page">
      <p role="status" className="text-sm text-ink-2">
        {t.classroom.joining}
      </p>
    </main>
  );
}
