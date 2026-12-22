import { Button, FormAlert, t } from '@ab/web-kit';
import { ImportCounts } from '@/features/messaging/contacts/import/ImportPage/ImportCounts';
import { InvalidDownload } from '@/features/messaging/contacts/import/ImportPage/InvalidDownload';
import type { ReviewStepProps } from './ReviewStep.types';
import { ReviewChoices } from './ReviewChoices';
import { reviewView } from './review-step.helpers';

export function ReviewStep(props: ReviewStepProps) {
  const v = reviewView(props);
  return (
    <section aria-label={t.crm.contacts.web.import.steps.review} className="grid gap-4">
      {v.summary && (
        <ImportCounts
          title={t.crm.contacts.web.import.summary}
          summary={v.summary}
          existingLabel={v.existingLabel}
        />
      )}
      <p className="text-sm text-ink-2">{t.crm.contacts.web.import.explain}</p>
      <InvalidDownload importId={props.imp.id} count={v.invalid} />
      <ReviewChoices
        choices={props.choices}
        tagOptions={v.tagOptions}
        ownerOptions={v.ownerOptions}
        onTag={v.setTag}
        onNewTag={v.setNewTag}
        onOwner={v.setOwner}
      />
      {props.error && <FormAlert>{props.error}</FormAlert>}
      <div className="flex flex-wrap gap-2">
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
