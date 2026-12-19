import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { AudioStrip } from './AudioStrip';

const noop = () => undefined;

/**
 * At 360 px in RTL and LTR, light and dark: the strip while the sound is held back, after a
 * refused try, and only its empty status line once it plays. The button keeps a 44 px target on
 * every width; under reduced motion the strip does not drop in.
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
          <AudioStrip blocked failed={false} onPlay={noop} />
          <AudioStrip blocked failed onPlay={noop} />
          <AudioStrip blocked={false} failed={false} onPlay={noop} />
        </section>
      ))}
    </div>
  );
}
