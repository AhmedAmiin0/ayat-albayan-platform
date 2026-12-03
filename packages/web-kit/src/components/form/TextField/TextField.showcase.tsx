import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const A = t.account;
const EMPTY = { phone_e164: '+20', current_password: '', full_name: '' };
const saved = () => Promise.resolve();

/** An LTR number, a secret one, then an empty required name with a hint; save shows each issue. */
function Fields() {
  const form = useAppForm(
    routeForm({ route: accountRoutes.updateProfile, send: saved, defaultValues: EMPTY }),
  );
  return (
    <form.AppForm>
      <form.FormFrame messages={A.errors} submitLabel={A.save} busyLabel={A.saving}>
        <form.AppField name="phone_e164">
          {(f) => <f.TextField dir="ltr" inputMode="tel" label={A.phone.label} />}
        </form.AppField>
        <form.AppField name="current_password">
          {(f) => <f.TextField dir="ltr" type="password" label={A.currentPassword} />}
        </form.AppField>
        <form.AppField name="full_name">
          {(f) => (
            <f.TextField required label={A.name.label} hint={A.name.title} messages={A.errors} />
          )}
        </form.AppField>
      </form.FormFrame>
    </form.AppForm>
  );
}

/**
 * Every state of the kit TextField at 360 px in RTL and LTR, light and dark. Nothing moves, so
 * reduced motion needs no variant; each input keeps the 44 px row of the kit Input.
 */
export function TextFieldShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="max-w-90 bg-card p-3"
        >
          <Fields />
        </section>
      ))}
    </div>
  );
}
