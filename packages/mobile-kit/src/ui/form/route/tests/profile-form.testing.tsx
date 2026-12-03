import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import type { ReactNode } from 'react';
import { t } from '../../../../lib/i18n/i18n';
import { useAppForm } from '../app-form';

export const LABELS = { field: 'name', save: 'save', saving: 'saving', button: 'save the name' };

type Send = (body: { full_name?: string }) => Promise<unknown>;

const options = (send: Send) =>
  routeForm({ route: accountRoutes.updateProfile, defaultValues: { full_name: 'Huda' }, send });

/** The name form of the pilot on the kit pieces, with a stubbed send. */
export function ProfileForm({ send }: { send: Send }) {
  const form = useAppForm(options(send));
  return (
    <form.AppForm>
      <form.FormFrame
        submitLabel={LABELS.save}
        busyLabel={LABELS.saving}
        accessibilityLabel={LABELS.button}
        messages={t.account.errors}
        changesOnly
      >
        <form.AppField name="full_name">
          {(f) => <f.TextField label={LABELS.field} messages={t.account.errors} hint="hint" />}
        </form.AppField>
      </form.FormFrame>
    </form.AppForm>
  );
}

/** A form context around a hook under test. */
export function profileWrapper(send: Send) {
  return function Wrapper({ children }: { children: ReactNode }) {
    const form = useAppForm(options(send));
    return <form.AppForm>{children}</form.AppForm>;
  };
}
