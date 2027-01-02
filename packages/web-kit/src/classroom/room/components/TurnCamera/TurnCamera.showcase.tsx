import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import { TurnCamera } from './TurnCamera';

const OWN: TileView = {
  key: 'me',
  identity: 'me',
  name: '',
  role: 'teacher',
  isLocal: true,
  kind: 'camera',
  speaking: false,
  micOn: true,
  hasVideo: true,
  videoRev: '',
  mirrored: true,
  isBoard: false,
  shareAllowed: true,
};
const STATES = ['ready', 'busy'] as const;
const press = () => undefined;

/**
 * In RTL and LTR, light and dark, on the dark of a picture: ready and turning, on a large tile and
 * on a small one, where only the sign is drawn in its 44 px target. Turning is another sign, which
 * beats softly and stands still under reduced motion.
 */
export function TurnCameraShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="flex gap-3 bg-inverse p-3"
        >
          {STATES.map((state) => (
            <TurnCamera key={state} tile={OWN} turn={{ state, press }} />
          ))}
          {STATES.map((state) => (
            <TurnCamera key={`small-${state}`} tile={OWN} turn={{ state, press }} small />
          ))}
        </section>
      ))}
    </div>
  );
}
