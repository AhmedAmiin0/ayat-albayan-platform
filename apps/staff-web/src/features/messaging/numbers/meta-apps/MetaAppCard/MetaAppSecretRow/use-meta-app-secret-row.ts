import { useId, useState } from 'react';
import { t } from '@ab/web-kit';
import { metaAppErrorText } from '@/features/messaging/numbers/meta-apps/meta-app-errors';
import { putMetaAppSecret } from '@/features/messaging/numbers/meta-apps/meta-apps-api';
import { useNumbersMutation } from '@/features/messaging/numbers/use-numbers-mutation';
import { isSaved, secretChip } from './meta-app-secret-row.helpers';
import type { MetaAppSecretRowProps } from './MetaAppSecretRow.types';

export function useMetaAppSecretRow({ view, name }: MetaAppSecretRowProps) {
  const [value, setValue] = useState('');
  const [confirming, setConfirming] = useState(false);
  const put = useNumbersMutation(putMetaAppSecret, {
    onDone: () => setValue(''),
    note: t.numbers.secret.saved,
  });
  const saved = isSaved(view, name);
  return {
    labelId: useId(),
    label: t.metaApps.secrets[name],
    saved,
    chip: secretChip(saved),
    value,
    setValue,
    saveOff: value.trim() === '' || put.isPending,
    save: () => put.mutate({ id: view.id, name, value: value.trim() }),
    error: put.isError ? metaAppErrorText(put.error) : null,
    confirming,
    askClear: () => setConfirming(true),
    stopClear: () => setConfirming(false),
  };
}
