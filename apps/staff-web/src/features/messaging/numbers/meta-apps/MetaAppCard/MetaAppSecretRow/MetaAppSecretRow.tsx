import { Button, FormAlert, Input, StatusChip, t } from '@ab/web-kit';
import { ClearSecretDialog } from './ClearSecretDialog';
import type { MetaAppSecretRowProps } from './MetaAppSecretRow.types';
import { useMetaAppSecretRow } from './use-meta-app-secret-row';

/** One secret: whether it is saved, and for managers a never-prefilled field and a removal. */
export function MetaAppSecretRow(props: MetaAppSecretRowProps) {
  const row = useMetaAppSecretRow(props);
  return (
    <div
      role="group"
      aria-labelledby={row.labelId}
      className="grid gap-2 border-b border-rule py-2 last:border-b-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id={row.labelId} className="text-sm font-semibold text-ink">
          {row.label}
        </span>
        <StatusChip size="sm" {...row.chip} />
      </div>
      {props.manage && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="password"
            dir="ltr"
            autoComplete="new-password"
            spellCheck={false}
            aria-labelledby={row.labelId}
            className="w-full font-mono text-sm sm:w-auto"
            placeholder={t.metaApps.secrets.placeholder}
            value={row.value}
            onChange={(e) => row.setValue(e.target.value)}
          />
          <Button type="button" size="sm" disabled={row.saveOff} onClick={row.save}>
            {t.metaApps.secrets.save}
          </Button>
          {row.saved && (
            <Button type="button" size="sm" variant="danger-quiet" onClick={row.askClear}>
              {t.metaApps.secrets.clear}
            </Button>
          )}
        </div>
      )}
      {row.error && <FormAlert>{row.error}</FormAlert>}
      {row.confirming && (
        <ClearSecretDialog appId={props.view.id} name={props.name} onClose={row.stopClear} />
      )}
    </div>
  );
}
