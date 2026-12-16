import { numberSecretSchema } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { secretChip } from '@/ops/meta-apps/meta-apps-words';
import { useWriteMetaAppSecret } from '@/ops/meta-apps/use-meta-apps';
import type { MetaAppSecretProps } from './MetaAppSecret.types';

/**
 * A write-only input: the typed value is sent once and cleared, never read back. Clearing asks
 * first, like the web: the linked numbers stop using the secret.
 */
export function useMetaAppSecret({ app, name }: MetaAppSecretProps) {
  const [value, setValue] = useState('');
  const [confirming, setConfirming] = useState(false);
  const write = useWriteMetaAppSecret(app.id);
  const parsed = numberSecretSchema.safeParse({ value });
  const s = t.metaApps.secrets;
  const isSet = app[`has_${name}` as const];
  const save = () => {
    if (!parsed.success) return;
    write.mutate({ name, value: parsed.data.value }, { onSuccess: () => setValue('') });
  };
  return {
    value,
    setValue,
    isSet,
    label: s[name],
    chip: secretChip(isSet),
    blank: !parsed.success,
    busy: write.isPending,
    error: write.isError ? t.metaApps.errors.generic : null,
    saveLabel: `${s.save} — ${s[name]}`,
    clearLabel: `${s.clear} — ${s[name]}`,
    clearMessage: s.clearConfirm.replace('{name}', () => s[name]),
    confirming,
    save,
    ask: () => setConfirming(true),
    cancel: () => setConfirming(false),
    clear: () => write.mutate({ name, value: null }, { onSuccess: () => setConfirming(false) }),
  };
}
