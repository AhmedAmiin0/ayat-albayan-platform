import type { MetaAppView } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { checkMetaApp } from '@/features/messaging/numbers/meta-apps/meta-apps-api';

/** A read with no write: nothing to refetch afterwards. */
export function useMetaAppCheck(view: MetaAppView) {
  const check = useMutation({ mutationFn: checkMetaApp });
  const words = t.metaApps.actions;
  return {
    run: () => check.mutate(view.id),
    pending: check.isPending,
    label: check.isPending ? words.checking : words.check,
    failed: check.isError,
    result: check.data,
  };
}
