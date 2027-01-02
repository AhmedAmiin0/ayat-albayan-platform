import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import type { DeviceTrouble } from '@ab/web-kit/classroom/room/device-trouble/device-trouble.schemas';
import { DeviceTroubles } from './DeviceTroubles';

const STATES: readonly (readonly DeviceTrouble[])[] = [
  [{ device: 'cam', kind: 'busy' }],
  [{ device: 'cam', kind: 'lost' }],
  [
    { device: 'mic', kind: 'denied' },
    { device: 'cam', kind: 'denied' },
  ],
];
const noop = () => undefined;

/**
 * At 360 px in RTL and LTR, light and dark: a camera another app holds, one that stopped by itself,
 * and both refused with this browser's steps. The words carry each state, never colour alone; the
 * buttons keep a 44 px target on every width, and nothing moves under reduced motion.
 */
export function DeviceTroublesShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-4 bg-page p-3"
        >
          {STATES.map((troubles) => (
            <DeviceTroubles
              key={troubles.map(({ kind }) => kind).join()}
              troubles={troubles}
              onRetry={noop}
              onClose={noop}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
