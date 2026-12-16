import { t } from '@ab/web-kit';
import { clearMetaAppSecret } from '@/features/messaging/numbers/meta-apps/meta-apps-api';
import { useNumbersMutation } from '@/features/messaging/numbers/use-numbers-mutation';
import type { ClearSecretDialogProps } from './ClearSecretDialog.types';

export function useClearSecretDialog({ appId, name, onClose }: ClearSecretDialogProps) {
  const remove = useNumbersMutation(clearMetaAppSecret, {
    onDone: onClose,
    note: t.numbers.secret.cleared,
  });
  const label = t.metaApps.secrets[name];
  return {
    title: `${t.metaApps.secrets.clear}: ${label}`,
    text: t.metaApps.secrets.clearConfirm.replace('{name}', label),
    clear: () => remove.mutate({ id: appId, name }),
    pending: remove.isPending,
    failed: remove.isError,
  };
}
