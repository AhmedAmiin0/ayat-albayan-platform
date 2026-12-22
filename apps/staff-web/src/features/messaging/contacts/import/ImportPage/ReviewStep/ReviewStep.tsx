import { Button, FormAlert, t } from '@ab/web-kit';
import { ImportCounts } from '@/features/messaging/contacts/import/ImportPage/ImportCounts';
import type { ReviewStepProps } from './ReviewStep.types';
import { ReviewChoices } from './ReviewChoices';
import { useReviewStep } from './use-review-step';

export function ReviewStep(props: ReviewStepProps) {
  const v = useReviewStep(props);
  return (
    <section aria-label={t.crm.contacts.web.import.steps.review} className="grid gap-4">
      {v.summary && <ImportCounts title={t.crm.contacts.web.import.summary} summary={v.summary} />}
      <p className="text-sm text-ink-2">{t.crm.contacts.web.import.explain}</p>
      {v.invalid && (
        <Button
          variant="secondary"
          className="justify-self-start"
          disabled={v.downloading}
          onClick={v.download}
        >
          {v.downloadLabel}
        </Button>
      )}
      {v.downloadFailed && <FormAlert>{t.crm.contacts.web.import.downloadFailed}</FormAlert>}
      <ReviewChoices
        choices={props.choices}
        tagOptions={v.tagOptions}
        ownerOptions={v.ownerOptions}
        canNewTag={props.canNewTag}
        onTag={v.setTag}
        onNewTag={v.setNewTag}
        onOwner={v.setOwner}
      />
      {v.failed && <FormAlert>{t.common.error}</FormAlert>}
      <div className="flex gap-2">
        <Button variant="ghost" onClick={props.onBack}>
          {t.crm.contacts.web.import.back}
        </Button>
        <Button disabled={props.busy} onClick={props.onRun}>
          {t.crm.contacts.web.import.run}
        </Button>
      </div>
    </section>
  );
}
