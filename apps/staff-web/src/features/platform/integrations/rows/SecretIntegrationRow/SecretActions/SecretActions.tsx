import { Button, FormAlert, t } from '@ab/web-kit';
import { ClearSecretDialog } from '@/features/platform/integrations/rows/SecretIntegrationRow/ClearSecretDialog';
import type { SecretActionsProps } from '@/features/platform/integrations/rows/SecretIntegrationRow/SecretIntegrationRow.types';

export function SecretActions({ row, item, secretKey }: SecretActionsProps) {
  const s = t.integrations;
  const { typed, invalid, words, save, clear, confirming, setConfirming } = row;
  return (
    <>
      <Button
        type="button"
        size="sm"
        disabled={typed === '' || invalid || save.isPending}
        onClick={() => save.mutate({ key: secretKey, value: typed })}
      >
        {s.saveSecret}
      </Button>
      {item.source === 'db' && (
        <Button type="button" size="sm" variant="danger-quiet" onClick={() => setConfirming(true)}>
          {s.clearSecret}
        </Button>
      )}
      {(save.isError || clear.isError) && <FormAlert>{t.common.error}</FormAlert>}
      {confirming && (
        <ClearSecretDialog
          label={words.label}
          pending={clear.isPending}
          onCancel={() => setConfirming(false)}
          onConfirm={() => clear.mutate(secretKey)}
        />
      )}
    </>
  );
}
