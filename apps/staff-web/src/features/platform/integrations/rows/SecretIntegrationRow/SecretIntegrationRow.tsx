import { Input, t } from '@ab/web-kit';
import { SettingRow } from '@/components/settings/fields/SettingRow';
import { DeveloperKey } from '@/features/platform/integrations/rows/DeveloperKey';
import { SecretStatusChip } from '@/features/platform/integrations/rows/SecretStatusChip';
import { SecretActions } from './SecretActions';
import type { SecretIntegrationRowProps } from './SecretIntegrationRow.types';
import { useSecretIntegrationRow } from './use-secret-integration-row';

/** Never prefilled or shown; the API refuses a Stripe key whose mode is not enabled. */
export function SecretIntegrationRow({ item, onNote }: SecretIntegrationRowProps) {
  const { secretKey, ...row } = useSecretIntegrationRow({ item, onNote });
  if (secretKey === null) return null;
  return (
    <SettingRow
      label={row.words.label}
      hint={row.words.hint}
      error={row.invalid ? t.integrations.invalid : undefined}
      extra={
        <>
          <SecretStatusChip item={item} />
          <DeveloperKey name={item.key} />
        </>
      }
    >
      {(p) => (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            {...p}
            type="password"
            dir="ltr"
            autoComplete="new-password"
            spellCheck={false}
            className="w-full font-mono text-sm sm:w-[220px]"
            placeholder={t.integrations.secretPlaceholder}
            value={row.value}
            onChange={(e) => row.setValue(e.target.value)}
          />
          <SecretActions row={row} item={item} secretKey={secretKey} />
        </div>
      )}
    </SettingRow>
  );
}
