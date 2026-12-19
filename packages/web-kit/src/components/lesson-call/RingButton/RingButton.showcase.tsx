import type { RingButtonView } from '@ab/client-core';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RingButton } from './RingButton';

const noop = () => undefined;
const left = { key: 'left', n: 2 } as const;
const spent = { key: 'tomorrow', n: 2 } as const;
const view = (over: Partial<RingButtonView>): RingButtonView => ({
  ...{ show: true, label: 'toStudent', enabled: true, status: null, hint: left },
  ...over,
});

const FACES: readonly { key: string; view: RingButtonView; refusal?: string }[] = [
  { key: 'to-student', view: view({}) },
  { key: 'to-teacher', view: view({ label: 'toTeacher' }) },
  { key: 'ringing', view: view({ label: 'ringing', enabled: false, hint: null }) },
  { key: 'declined', view: view({ status: 'declined' }) },
  { key: 'missed', view: view({ status: 'missed' }) },
  { key: 'answered', view: view({ status: 'answered' }) },
  {
    key: 'limit',
    view: view({ label: 'limit', enabled: false, status: 'missed', hint: spent }),
    refusal: t.lessonCall.refusal.daily_limit,
  },
];

/**
 * At 360 px in RTL and LTR, light and dark: each face of the ring button (docs/79 §2), from the
 * enabled ring to the spent day with its refusal. The 48 px button is the only target; it only
 * fades when disabled, so reduced motion changes nothing; role status / alert carry the lines.
 */
export function RingButtonShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-3 bg-raised p-3"
        >
          {FACES.map((face) => (
            <RingButton
              key={face.key}
              view={face.view}
              name="سهيلة"
              refusal={face.refusal ?? null}
              onRing={noop}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
