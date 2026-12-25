import { ClosingFrame } from '@ab/web-kit/classroom/closing/ClosingFrame';
import { t } from '@ab/web-kit/lib/i18n/i18n';

/** Between leaving one call engine and joining the next: nothing for the person to do but wait. */
export function MovingRoom() {
  const { title, body } = t.roomFlow.moving;
  return (
    <ClosingFrame icon="arrows-up-down">
      <div role="status" className="grid gap-4">
        <h1 className="text-xl font-bold">{title}</h1>
        <p className="text-sm text-ink-2">{body}</p>
      </div>
    </ClosingFrame>
  );
}
