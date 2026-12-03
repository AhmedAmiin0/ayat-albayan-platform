import type { NumberSecretName } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { clearNumberSecret } from '@/features/messaging/numbers/numbers-api';
import { useNumbersMutation } from '@/features/messaging/numbers/use-numbers-mutation';

export function useClearSecret(id: string, name: NumberSecretName) {
  const [confirming, setConfirming] = useState(false);
  const clear = useNumbersMutation(clearNumberSecret, {
    onDone: () => setConfirming(false),
    note: t.numbers.secret.cleared,
  });
  return {
    confirming,
    clear,
    ask: () => setConfirming(true),
    close: () => setConfirming(false),
    confirm: () => clear.mutate({ id, name }),
  };
}
