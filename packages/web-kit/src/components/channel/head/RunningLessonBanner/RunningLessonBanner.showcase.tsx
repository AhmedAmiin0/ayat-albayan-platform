import { LESSON_BAR_SAMPLES } from '@ab/client-core';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { RunningLessonBanner } from './RunningLessonBanner';

const noop = () => undefined;
const { running: LESSON, at: AT } = LESSON_BAR_SAMPLES;
const BACK = { ...LESSON, inside: true };

/**
 * At 360 px in RTL and LTR, light and dark: the chat's own banner with «join», the viewer back in
 * the room, a named row of the chat list's top bar, and a join on its way. The 44 px button is the
 * only target; nothing moves, so reduced motion changes nothing.
 */
export function RunningLessonBannerShowcase() {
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
          <RunningLessonBanner lesson={LESSON} at={AT} tz="Asia/Riyadh" onJoin={noop} />
          <RunningLessonBanner lesson={BACK} at={AT} tz="Africa/Cairo" onJoin={noop} />
          <RunningLessonBanner
            lesson={LESSON}
            at={AT}
            tz="Asia/Riyadh"
            name="سهيلة"
            onJoin={noop}
          />
          <RunningLessonBanner lesson={LESSON} at={AT} tz="Asia/Riyadh" onJoin={noop} busy />
        </section>
      ))}
    </div>
  );
}
