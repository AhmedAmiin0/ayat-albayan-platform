import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RecIndicator } from '@ab/web-kit/classroom/recordings/RecIndicator';
import { RoomIcon } from '@ab/web-kit/classroom/room/components/room-icons';
import { ContextHeader } from '@ab/web-kit/classroom/flow/ContextHeader';
import { peopleIn, peopleWords } from '@ab/web-kit/classroom/flow/people-words';
import { isAlone } from '@ab/web-kit/classroom/flow/spotlight';
import type { Props } from './RoomTopBar.types';

export function RoomTopBar({ snap, context, onPeople }: Props) {
  const n = peopleIn(snap);
  // Alone, the waiting stage says it.
  const joining = snap.status === 'connecting' && !isAlone(snap.tiles);
  return (
    <div className="-mx-3 -mt-3 sm:-mx-4 sm:-mt-4">
      <ContextHeader context={context}>
        {joining && (
          <p role="status" className="text-xs text-ink-2">
            {t.classroom.joining}
          </p>
        )}
        {snap.isRecording && <RecIndicator />}
        <button
          type="button"
          onClick={onPeople}
          aria-label={t.mobileRoom.count.replace('{n}', String(n))}
          className="ab-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-rule-strong px-3 text-xs font-semibold text-ink-2"
        >
          <RoomIcon name="people" className="size-4" />
          <span role="status">{peopleWords(snap)}</span>
        </button>
      </ContextHeader>
    </div>
  );
}
