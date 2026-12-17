import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { PushOffer } from './PushOffer';

const noop = () => undefined;

/**
 * At 360 px in RTL and LTR, light and dark: the offer, its tap at work, and a failed tap that keeps
 * the button. Kit md buttons are 48 px on phones; nothing moves, so reduced motion changes nothing.
 */
export function WebPushBannerShowcase() {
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
          <PushOffer busy={false} failed={false} onEnable={noop} onLater={noop} />
          <PushOffer busy failed={false} onEnable={noop} onLater={noop} />
          <PushOffer busy={false} failed onEnable={noop} onLater={noop} />
        </section>
      ))}
    </div>
  );
}
