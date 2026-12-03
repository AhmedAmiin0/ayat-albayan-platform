import { routeForm } from '@ab/client-core';
import { ACCOUNT_NAME_MAX, ACCOUNT_NAME_MIN, accountRoutes } from '@ab/shared';
import { t } from '@ab/web-kit';
import { useAppForm } from '@ab/web-kit/lib/form';
import { updateProfile } from '@/features/people/account/api';
import { useAccountSave } from '@/features/people/account/use-account-save';
import type { SectionProps } from '@/features/people/account/sections/section-props';

/** The name form: checked with the route's own body schema, then saved through the account save. */
export function useNameSection({ profile, onDone }: SectionProps) {
  const save = useAccountSave({ save: updateProfile, toast: t.account.toast.name, onDone });
  const form = useAppForm(
    routeForm({
      route: accountRoutes.updateProfile,
      defaultValues: { full_name: profile.full_name },
      send: save.send,
    }),
  );
  const hint = t.account.name.hint
    .replace('{min}', String(ACCOUNT_NAME_MIN))
    .replace('{max}', String(ACCOUNT_NAME_MAX));
  return { form, hint };
}
