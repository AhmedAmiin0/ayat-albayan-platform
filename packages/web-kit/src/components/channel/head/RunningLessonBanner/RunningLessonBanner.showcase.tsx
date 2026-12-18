import { LESSON_BAR_SAMPLES } from '@ab/client-core';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { RunningLessonBanner } from './RunningLessonBanner';

const noop = () => undefined;
const { running: LESSON, at: AT } = LESSON_BAR_SAMPLES;
const BACK = { ...LESSON, inside: true };
const TIME_UP = { serverNow: '2026-12-18T14:50:00.000Z', elapsedMs: 0 };
const REFUSED = { ...LESSON, can_join: false as const };

/**
 * At 360 px in RTL and LTR, light and dark: the chat's own banner with «join», the viewer back in
 * the room, a named row of the chat list's top bar, a join on its way, time up while out, and
 * time up with a join back refused (no button).
 * The 44 px button is the only target; nothing moves, so reduced motion changes nothing.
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
          <RunningLessonBanner lesson={LESSON} at={TIME_UP} tz="Asia/Riyadh" onJoin={noop} />
          <RunningLessonBanner lesson={REFUSED} at={TIME_UP} tz="Asia/Riyadh" onJoin={noop} />
        </section>
      ))}
    </div>
  );
}
