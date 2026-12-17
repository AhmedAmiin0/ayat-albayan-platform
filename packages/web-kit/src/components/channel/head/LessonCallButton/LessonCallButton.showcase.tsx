import type { CallButtonState } from '@ab/client-core';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { LessonCallButton } from './LessonCallButton';

const noop = () => undefined;
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const STATES: readonly CallButtonState[] = [
  { kind: 'enabled', lessonId: LESSON, endsAt: '2026-12-18T14:45:00.000Z' },
  {
    ...{ kind: 'disabled', reason: 'before_window', lessonId: LESSON },
    ...{ startsAt: '2026-12-18T14:00:00.000Z', opensAt: '2026-12-18T13:45:00.000Z' },
  },
  { kind: 'disabled', reason: 'no_lesson' },
  { kind: 'loading' },
];

/**
 * At 360 px in RTL and LTR, light and dark: open in the window, disabled before it with the next
 * lesson's time, disabled with none ahead, and loading. A 44 px target whose note describes it;
 * nothing moves, so reduced motion changes nothing.
 */
export function LessonCallButtonShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-2 bg-raised p-3"
        >
          {STATES.map((state, i) => (
            <LessonCallButton key={i} state={state} tz="Asia/Riyadh" onCall={noop} />
          ))}
        </section>
      ))}
    </div>
  );
}
