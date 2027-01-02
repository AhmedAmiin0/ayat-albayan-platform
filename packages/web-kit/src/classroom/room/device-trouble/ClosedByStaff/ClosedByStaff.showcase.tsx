import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { ClosedByStaff } from './ClosedByStaff';

const noop = () => undefined;
const ROOM = { forgetStaffClosed: noop, toggleMic: noop, toggleCamera: noop };

/**
 * At 360 px in RTL and LTR, light and dark: the microphone and the camera closed by the staff. Each
 * line says who did it in words; its buttons keep a 44 px target, and nothing moves.
 */
export function ClosedByStaffShowcase() {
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
          <ClosedByStaff room={{ ...ROOM, staffClosed: ['mic', 'cam'] }} />
        </section>
      ))}
    </div>
  );
}
