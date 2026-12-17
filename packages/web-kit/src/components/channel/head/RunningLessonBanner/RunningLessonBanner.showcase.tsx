import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { RunningLessonBanner } from './RunningLessonBanner';

const noop = () => undefined;
const LESSON = {
  lesson_id: 'a1111111-1111-4111-8111-111111111111',
  started_at: '2026-12-18T14:00:00.000Z',
  ends_at: '2026-12-18T14:45:00.000Z',
  inside: false,
};
const AT = { serverNow: '2026-12-18T14:12:00.000Z', elapsedMs: 0 };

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
          <RunningLessonBanner
            lesson={{ ...LESSON, inside: true }}
            at={AT}
            tz="Africa/Cairo"
            onJoin={noop}
          />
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
