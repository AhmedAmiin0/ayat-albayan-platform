import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const A = t.account;
const never = () => new Promise<never>(() => undefined);
const refused = () => Promise.reject(new TypeError('offline'));

/** One frame: off until an edit then busy forever, or refused with no answer. */
function Frame({ send, changesOnly }: { send: () => Promise<unknown>; changesOnly: boolean }) {
  const form = useAppForm(
    routeForm({ route: accountRoutes.updateProfile, defaultValues: { full_name: 'Huda' }, send }),
  );
  return (
    <form.AppForm>
      <form.FormFrame
        submitLabel={A.save}
        busyLabel={A.saving}
        variant="secondary"
        messages={A.errors}
        changesOnly={changesOnly}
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
          <Frame send={never} changesOnly />
          <Frame send={refused} changesOnly={false} />
        </section>
      ))}
    </div>
  );
}
