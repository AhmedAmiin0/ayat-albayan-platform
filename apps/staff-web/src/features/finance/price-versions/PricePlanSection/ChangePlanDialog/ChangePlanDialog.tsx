import { Button, Dialog, Field, FormAlert, Select, t } from '@ab/web-kit';
import type { ChangePlanDialogProps } from './ChangePlanDialog.types';
import { useChangePlanDialog } from './use-change-plan-dialog';

/** An audited move: later packages and renewals use the picked version, saved ones keep theirs. */
export function ChangePlanDialog(props: ChangePlanDialogProps) {
  const v = useChangePlanDialog(props);
  return (
    <Dialog
      layout="sheet"
      title={t.priceVersions.plan.change}
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="button" disabled={v.blocked} aria-busy={v.busy} onClick={v.submit}>
            {v.busy ? t.priceVersions.plan.changing : t.priceVersions.plan.confirm}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <Field label={t.priceVersions.plan.pick}>
          {(field) => (
            <Select {...field} value={v.choice} onChange={(e) => v.pick(e.target.value)}>
              {v.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {v.same && <p className="text-sm text-ink-3">{t.priceVersions.plan.same}</p>}
        <p className="text-sm text-pretty text-ink-2">{t.priceVersions.plan.recorded}</p>
        {v.failed && <FormAlert>{t.priceVersions.plan.error}</FormAlert>}
      </div>
    </Dialog>
  );
}
