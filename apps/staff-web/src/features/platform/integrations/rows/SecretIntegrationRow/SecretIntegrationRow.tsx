import { isIntegrationSecretKey } from '@ab/catalog';
import { Input, t } from '@ab/web-kit';
import { SettingRow } from '@/components/settings/fields/SettingRow';
import { DeveloperKey } from '@/features/platform/integrations/rows/DeveloperKey';
import { SecretStatusChip } from '@/features/platform/integrations/rows/SecretStatusChip';
import { SecretActions } from './SecretActions';
import type { SecretIntegrationRowProps } from './SecretIntegrationRow.types';
import { useSecretIntegrationRow } from './use-secret-integration-row';

const s = t.integrations;

/** Never prefilled or shown; the API refuses a Stripe key whose mode is not enabled. */
export function SecretIntegrationRow({ item, onNote }: SecretIntegrationRowProps) {
  const row = useSecretIntegrationRow({ item, onNote });
  if (!isIntegrationSecretKey(item.key)) return null;
  const key = item.key;
  return (
    <SettingRow
      label={row.words.label}
      hint={row.words.hint}
      error={row.invalid ? s.invalid : undefined}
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
            placeholder={s.secretPlaceholder}
            value={row.value}
            onChange={(e) => row.setValue(e.target.value)}
          />
          <SecretActions row={row} item={item} secretKey={key} />
        </div>
      )}
    </SettingRow>
  );
}
