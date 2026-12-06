import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const A = t.account;
const pending = () => new Promise<never>(() => undefined);

/** A frame with its save in a footer below it, as a dialog draws it; the send never settles. */
function Footer({ id }: { id: string }) {
  const route = accountRoutes.updateProfile;
  const form = useAppForm(routeForm({ route, send: pending, defaultValues: { full_name: '' } }));
  return (
    <form.AppForm>
      <form.FormFrame id={id} label={A.name.title} messages={A.errors}>
        <form.AppField name="full_name">
          {(f) => <f.TextField label={A.name.label} messages={A.errors} />}
        </form.AppField>
      </form.FormFrame>
      <footer className="flex justify-end gap-2 border-t border-rule pt-3">
        <form.FormSubmit form={id} label={A.save} busyLabel={A.saving} changesOnly />
      </footer>
    </form.AppForm>
  );
}

/**
 * The kit FormSubmit at 360 px in RTL and LTR, light and dark: a footer save off while the frame
 * is unchanged, then busy with its pending label.
 */
export function FormSubmitShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-4 bg-card p-3"
        >
          <Footer id={`submit-${f.key}`} />
        </section>
      ))}
    </div>
  );
}
