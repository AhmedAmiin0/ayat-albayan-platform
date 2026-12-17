import { LESSON_BAR_SAMPLES } from '@ab/client-core';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { LessonCallButton } from './LessonCallButton';

const noop = () => undefined;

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
          {LESSON_BAR_SAMPLES.calls.map((state, i) => (
            <LessonCallButton key={i} state={state} tz="Asia/Riyadh" onCall={noop} />
          ))}
        </section>
      ))}
    </div>
  );
}
