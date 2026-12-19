import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { AudioStrip } from './AudioStrip';

const noop = () => undefined;

/**
 * At 360 px in RTL and LTR, light and dark: the strip while the sound is held back, and nothing
 * once it plays. The 44 px button is its only target; under reduced motion it does not drop in.
 */
export function AudioStripShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-2 bg-page p-3"
        >
          <AudioStrip blocked onPlay={noop} />
          <AudioStrip blocked={false} onPlay={noop} />
        </section>
      ))}
    </div>
  );
}
