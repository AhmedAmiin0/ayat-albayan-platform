import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { t } from '../../../../lib/i18n/i18n';
import { useAppForm } from '../app-form';

const A = t.account;

/**
 * Every state of the kit TextField: empty and required, hinted, an LTR number, a secret one,
 * and each issue under its field after «save». The theme picks light or dark; nothing moves, so
 * reduced motion needs no variant. Each input keeps the Field's 44pt row and its label.
 */
export function TextFieldShowcase() {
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
          {(f) => <f.TextField label={A.phone.label} keyboardType="phone-pad" ltr />}
        </form.AppField>
        <form.AppField name="current_password">
          {(f) => <f.TextField label={A.currentPassword} secureTextEntry ltr />}
        </form.AppField>
      </form.FormFrame>
    </form.AppForm>
  );
}
