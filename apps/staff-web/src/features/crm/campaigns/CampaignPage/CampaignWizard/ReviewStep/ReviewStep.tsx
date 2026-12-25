import { Button, ButtonRow, FormAlert, InlineConfirm, QueryState, StickyBar, t } from '@ab/web-kit';
import type { ReviewStepProps } from './ReviewStep.types';
import { useReviewStep } from './use-review-step';

/** Who it reaches, who is left out and why, the message as sent, then a confirmed start. */
export function ReviewStep(props: ReviewStepProps) {
  const v = useReviewStep(props);
  return (
    <QueryState query={v.preview} rows={4} errorText={t.crm.campaigns.errors.load}>
      {() => (
        <div className="grid gap-4">
          <p className="text-base font-semibold tabular-nums">{v.reach}</p>
          <ul className="grid gap-1 text-sm text-ink-2">
            {v.reasons.map((r) => (
              <li key={r.key}>{r.text}</li>
            ))}
          </ul>
          {v.countsOnly && (
            <p className="text-sm text-ink-3">{t.crm.campaigns.review.countsOnly}</p>
          )}
          {v.body && (
            <section
              aria-label={t.crm.campaigns.review.preview}
              className="whitespace-pre-line rounded-md bg-sunk p-3 text-sm"
            >
              {v.body}
            </section>
          )}
          <p className="text-sm text-ink-2">{t.crm.campaigns.restHours}</p>
          {v.tested && <p className="text-sm text-ink-2">{t.crm.campaigns.testSent}</p>}
          {v.error && <FormAlert>{v.error}</FormAlert>}
          {v.asking && (
            <InlineConfirm
              message={v.confirmText}
              busy={v.starting}
              onConfirm={v.start}
              onCancel={v.cancel}
            />
          )}
          <StickyBar>
            <ButtonRow>
              <Button variant="secondary" onClick={props.onBack}>
                {t.crm.campaigns.actions.back}
              </Button>
              <Button variant="secondary" onClick={v.test} disabled={v.testing}>
                {t.crm.campaigns.test}
              </Button>
              <Button onClick={v.ask} disabled={!v.canStart}>
                {t.crm.campaigns.actions.start}
              </Button>
            </ButtonRow>
          </StickyBar>
        </div>
      )}
    </QueryState>
  );
}
