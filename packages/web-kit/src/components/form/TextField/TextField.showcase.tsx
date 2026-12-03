import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const A = t.account;

/** Empty and required, hinted, an LTR number and a secret one; save shows each issue. */
function Fields() {
  const form = useAppForm(
    routeForm({
      route: accountRoutes.updateProfile,
      defaultValues: { full_name: '', phone_e164: '+20', current_password: '' },
      send: () => Promise.resolve(),
    }),
  );
  return (
    <form.AppForm>
      <form.FormFrame submitLabel={A.save} busyLabel={A.saving} messages={A.errors}>
        <form.AppField name="full_name">
          {(f) => (
            <f.TextField label={A.name.label} hint={A.name.title} messages={A.errors} required />
          )}
        </form.AppField>
        <form.AppField name="phone_e164">
          {(f) => <f.TextField label={A.phone.label} inputMode="tel" dir="ltr" />}
        </form.AppField>
        <form.AppField name="current_password">
          {(f) => <f.TextField label={A.currentPassword} type="password" dir="ltr" />}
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
