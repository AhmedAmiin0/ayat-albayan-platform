import { Button, Field, FormAlert, Input, RequiredLegend, RadioChips, t } from '@ab/web-kit';
import { KindLine } from '@/features/teaching/feedback/public/KindLine';
import { RatingScale } from '@/features/teaching/feedback/public/RatingScale';
import { ContactFields } from './ContactFields';
import { RECOMMEND } from './feedback-texts';
import type { FeedbackFormProps } from './FeedbackForm.types';
import { useFeedbackForm } from './use-feedback-form';

/** The server sets kind and teacher; only rating, recommend, note and phone are sent. */
export function FeedbackForm(props: FeedbackFormProps) {
  const s = useFeedbackForm(props);
  return (
    <form noValidate ref={s.ref} className="grid gap-5" onSubmit={s.onSubmit}>
      <RequiredLegend />
      <Field label={t.feedback.teacher}>
        {(p) => (
          <Input {...p} readOnly value={props.form.teacherName} className="bg-sunk text-ink-2" />
        )}
      </Field>
      <KindLine kind={props.form.kind} />
      <RatingScale value={s.answers.rating} onChange={s.set.rating} invalid={s.missingRating} />
      <RadioChips
        name="feedback-recommend"
        legend={t.feedback.recommend}
        options={RECOMMEND}
        value={s.answers.recommend}
        onChange={s.set.recommend}
        invalid={s.missingRecommend}
        required
      />
      <ContactFields
        note={s.answers.note}
        onNote={s.set.note}
        phone={s.answers.phone}
        onPhone={s.set.phone}
        badPhone={s.badPhone}
      />
      {s.missingRating && <FormAlert>{t.feedback.pickRating}</FormAlert>}
      {s.missingRecommend && <FormAlert>{t.feedback.pickRecommend}</FormAlert>}
      {s.problemText && <FormAlert>{s.problemText}</FormAlert>}
      <Button type="submit" size="lg" disabled={s.pending} className="w-full">
        {s.pending ? t.feedback.sending : t.feedback.submit}
      </Button>
    </form>
  );
}
