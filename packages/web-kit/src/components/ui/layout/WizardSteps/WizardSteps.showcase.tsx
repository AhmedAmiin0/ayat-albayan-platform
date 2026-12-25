import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { WizardSteps } from './WizardSteps';

const AR = ['الجمهور', 'الرسالة', 'المراجعة'];
const EN = ['Audience', 'Message', 'Review'];

/**
 * In RTL and LTR, light and dark: the first, the middle and the last step. Nothing moves, so
 * reduced motion changes nothing; each step row is at least 44 px; the list is an ordered list
 * whose current item says aria-current="step".
 */
export function WizardStepsShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-160 gap-2 bg-raised p-3"
        >
          {[0, 1, 2].map((current) => (
            <WizardSteps
              key={current}
              labels={f.dir === 'rtl' ? AR : EN}
              current={current}
              stepOf={f.dir === 'rtl' ? 'الخطوة {n} من {total}' : 'Step {n} of {total}'}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
