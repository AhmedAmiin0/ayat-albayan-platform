import { InlineConfirm } from '@ab/web-kit/components/ui/feedback/InlineConfirm';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { Field } from '@ab/web-kit/components/ui/form/Field';
import { Input } from '@ab/web-kit/components/ui/form/Input';
import { ButtonRow } from '@ab/web-kit/components/ui/layout/button-row';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { RequestStepProps } from './RequestStep.types';

/** One step of the answer: accept asks once in place; decline takes an optional note. */
export function RequestStep(v: RequestStepProps) {
  if (v.step === 'accept') {
    return (
      <InlineConfirm
        message={t.studentChannel.cards.confirmAccept}
        confirmLabel={t.studentChannel.cards.accept}
        busy={v.pending}
        onConfirm={v.accept}
        onCancel={v.back}
      />
    );
  }
  return v.step === 'decline' ? (
    <div className="grid gap-2">
      <Field label={t.studentChannel.cards.declineNote}>
        {(c) => (
          <Input {...c} dir="auto" value={v.note} onChange={(e) => v.setNote(e.target.value)} />
        )}
      </Field>
      <ButtonRow>
        <Button size="sm" variant="danger-quiet" disabled={v.pending} onClick={v.decline}>
          {t.studentChannel.cards.declineSend}
        </Button>
        <Button size="sm" variant="secondary" onClick={v.back}>
          {t.common.cancel}
        </Button>
      </ButtonRow>
    </div>
  ) : (
    <ButtonRow>
      <Button size="sm" disabled={v.pending} onClick={() => v.ask('accept')}>
        {t.studentChannel.cards.accept}
      </Button>
      <Button size="sm" variant="secondary" disabled={v.pending} onClick={() => v.ask('decline')}>
        {t.studentChannel.cards.decline}
      </Button>
    </ButtonRow>
  );
}
