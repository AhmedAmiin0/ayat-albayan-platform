import { Button, FilterPills, Section, t } from '@ab/mobile-kit';
import { RescheduleHeading } from '@/teaching/reschedule/RescheduleForm';
import { ChoicePanel } from './ChoicePanel';
import type { LessonDecisionProps } from './LessonDecision.types';
import { LessonNotes } from './LessonNotes';
import { Refusal } from './Refusal';
import { useLessonDecision } from './use-lesson-decision';
import { WhoIsTold } from './WhoIsTold';

/** One lesson of the leave: who learns and when, the four choices, who is told, and the save. */
export function LessonDecision(props: LessonDecisionProps) {
  const s = useLessonDecision(props);
  return (
    <Section title={props.place}>
      <RescheduleHeading names={s.names} startsAt={props.row.lesson.starts_at} tz={s.tz} />
      <LessonNotes notes={s.notes} onAnswer={s.answerRequest} />
      <FilterPills
        items={s.choices}
        value={s.draft.choice ?? ''}
        onChange={(choice) => (choice ? s.change({ choice }) : undefined)}
        accessibilityLabel={t.hr.phone.lessons.decisionFor.replace('{student}', s.names)}
        role="radiogroup"
        fit
      />
      {s.draft.choice === null ? null : (
        <ChoicePanel
          row={props.row}
          choice={s.draft.choice}
          draft={s.draft}
          candidates={s.candidates}
          onChange={s.change}
        />
      )}
      {s.told === null ? null : <WhoIsTold told={s.told} />}
      <Refusal failure={s.failure} />
      <Button
        label={s.saving ? t.hr.phone.lessons.saving : t.hr.phone.lessons.save}
        busy={s.saving}
        disabled={!s.ready}
        onPress={s.save}
      />
      {props.onSkip === null ? null : (
        <Button
          variant="ghost"
          label={t.hr.phone.lessons.skip}
          disabled={s.saving}
          onPress={props.onSkip}
        />
      )}
    </Section>
  );
}
