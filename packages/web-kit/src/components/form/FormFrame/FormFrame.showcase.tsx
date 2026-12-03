import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { FrameCase } from './FormFrame.types';

const A = t.account;
const CASES: FrameCase[] = [
  { name: 'unchanged', changesOnly: true, send: () => new Promise<never>(() => undefined) },
  { name: 'refused', changesOnly: false, send: () => Promise.reject(new TypeError('offline')) },
];

/** One frame of a case: off until an edit then busy forever, or refused with no answer. */
function Frame({ send, changesOnly }: FrameCase) {
  const route = accountRoutes.updateProfile;
  const form = useAppForm(routeForm({ route, send, defaultValues: { full_name: 'Huda' } }));
  return (
    <form.AppForm>
      <form.FormFrame
        variant="secondary"
        changesOnly={changesOnly}
        messages={A.errors}
        submitLabel={A.save}
        busyLabel={A.saving}
      >
        <form.AppField name="full_name">
          {(f) => <f.TextField label={A.name.label} />}
        </form.AppField>
      </form.FormFrame>
    </form.AppForm>
  );
}

/**
 * The kit FormFrame at 360 px in RTL and LTR, light and dark: its save is off while unchanged,
 * busy with its pending label, and a form line read as an alert when the server does not answer.
 */
export function FormFrameShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-6 bg-card p-3"
        >
          {CASES.map((c) => (
            <Frame key={c.name} {...c} />
          ))}
        </section>
      ))}
    </div>
  );
}
