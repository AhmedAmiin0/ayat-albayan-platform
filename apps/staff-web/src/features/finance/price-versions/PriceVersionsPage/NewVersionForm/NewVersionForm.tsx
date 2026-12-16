import { Button, t } from '@ab/web-kit';
import { DraftPrices } from './DraftPrices';
import type { NewVersionFormProps } from './NewVersionForm.types';
import { PublishConfirm } from './PublishConfirm';
import { useNewVersionForm } from './use-new-version-form';

/** A copy of the current prices to edit; publishing checks it first, then asks to confirm. */
export function NewVersionForm(props: NewVersionFormProps) {
  const v = useNewVersionForm(props);
  return (
    <v.form.AppForm>
      <section className="grid gap-3 border-y border-rule py-4">
        <h2 className="font-display text-h4 font-bold text-ink">{v.title}</h2>
        <p className="text-sm text-pretty text-ink-2">{t.priceVersions.draftHint}</p>
        <v.form.FormFrame
          label={v.title}
          submitLabel={t.priceVersions.publish}
          messages={v.messages}
          actions={
            <Button type="button" variant="ghost" onClick={props.onCancel}>
              {t.priceVersions.discard}
            </Button>
          }
        >
          <DraftPrices
            rows={v.rows}
            field={(cell) => (
              <v.form.AppField key={cell.minutes} name={cell.field}>
                {(f) => <f.TextField {...v.priceInput(cell.minutes)} />}
              </v.form.AppField>
            )}
          />
          <v.form.AppField name="note">
            {(f) => (
              <f.TextField
                label={t.priceVersions.note}
                hint={t.priceVersions.noteHint}
                messages={v.messages}
              />
            )}
          </v.form.AppField>
        </v.form.FormFrame>
      </section>
      {v.confirming && (
        <PublishConfirm
          changes={v.changes}
          busy={v.busy}
          stale={v.stale}
          failed={v.failed}
          onConfirm={v.confirm}
          onBack={v.back}
        />
      )}
    </v.form.AppForm>
  );
}
