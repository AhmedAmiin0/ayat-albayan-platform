import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { t, useAccountAction, useAppForm } from '@ab/mobile-kit';
import { patchProfile } from '@/account/hooks/account-api';
import type { NameSectionProps } from './NameSection.types';

/** The name form: checked by the route's own body schema, sent through the section's action. */
export function useNameSection({ profile }: NameSectionProps) {
  const action = useAccountAction({ run: patchProfile, success: t.account.toast.name });
  const form = useAppForm(
    routeForm({
      route: accountRoutes.updateProfile,
      defaultValues: { full_name: profile.full_name },
      send: action.send,
    }),
  );
  return { form, notice: action.notice };
}
