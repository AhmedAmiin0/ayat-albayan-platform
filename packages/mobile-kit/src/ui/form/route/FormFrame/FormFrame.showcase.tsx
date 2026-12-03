import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { useAppForm } from '../app-form';

const A = t.account;
const never = () => new Promise<never>(() => undefined);
const refused = () => Promise.reject(new TypeError('offline'));

/** One frame: its save is off until an edit, then busy forever or refused with no answer. */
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
        accessibilityLabel={`${A.save} — ${A.name.title}`}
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
 * The kit FormFrame: off while unchanged, busy with its pending label, and a form line read as
 * an alert when the server does not answer, in RTL and in an LTR island.
 */
export function FormFrameShowcase() {
  return (
    <View style={{ gap: space[6] }}>
      <Frame send={never} changesOnly />
      <Frame send={refused} changesOnly={false} />
      <View style={{ direction: 'ltr' }}>
        <Frame send={refused} changesOnly={false} />
      </View>
    </View>
  );
}
