import { t } from '@ab/web-kit';
import { MovingRoom } from '@ab/web-kit/room';
import type { JoiningProps } from './Joining.types';

/** Until the join is answered: a room that moved to another call engine says so. */
export function Joining({ moved }: JoiningProps) {
  if (moved) return <MovingRoom />;
  return (
    <main className="grid min-h-dvh place-items-center bg-page">
      <p role="status" className="text-sm text-ink-2">
        {t.classroom.joining}
      </p>
    </main>
  );
}
