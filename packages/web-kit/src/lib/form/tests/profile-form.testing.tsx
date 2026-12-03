import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import type { ReactNode } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';

export const LABELS = { field: 'name', save: 'save', saving: 'saving' };

type Send = (body: { full_name?: string }) => Promise<unknown>;

/** The pilot's name form options, starting from a saved name, with a stubbed send. */
function useProfileForm(send: Send) {
  const route = accountRoutes.updateProfile;
  return useAppForm(routeForm({ route, send, defaultValues: { full_name: 'Huda' } }));
}

/** A form context around a hook under test. */
export function profileWrapper(send: Send) {
  return function Wrapper({ children }: { children: ReactNode }) {
    const form = useProfileForm(send);
    return <form.AppForm>{children}</form.AppForm>;
  };
}

/** The name form of the pilot on the web kit pieces. */
export function ProfileForm({ send }: { send: Send }) {
  const form = useProfileForm(send);
  const own = t.account.errors;
  return (
    <form.AppForm>
      <form.FormFrame
        messages={own}
        submitLabel={LABELS.save}
        busyLabel={LABELS.saving}
        changesOnly
      >
        <form.AppField name="full_name">
          {(f) => <f.TextField hint="hint" label={LABELS.field} messages={own} />}
        </form.AppField>
      </form.FormFrame>
    </form.AppForm>
  );
}
