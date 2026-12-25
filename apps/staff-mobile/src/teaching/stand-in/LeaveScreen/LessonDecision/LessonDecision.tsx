import { Button, FilterPills, Note, Section, t } from '@ab/mobile-kit';
import { RescheduleHeading } from '@/teaching/reschedule/RescheduleForm';
import { ChoicePanel } from './ChoicePanel';
import type { LessonDecisionProps } from './LessonDecision.types';
import { Refusal } from './Refusal';
import { useLessonDecision } from './use-lesson-decision';
import { WhoIsTold } from './WhoIsTold';

/** One lesson of the leave: who learns and when, the four choices, who is told, and the save. */
export function LessonDecision(props: LessonDecisionProps) {
  const s = useLessonDecision(props);
  return (
    <Section title={props.place}>
      <RescheduleHeading names={s.names} startsAt={props.row.lesson.starts_at} tz={s.tz} />
      {s.asked === null ? null : <Note>{s.asked}</Note>}
      <FilterPills
        items={s.choices}
        value={s.draft.choice}
        onChange={(choice) => s.change({ choice })}
        accessibilityLabel={t.hr.phone.lessons.decisionFor.replace('{student}', s.names)}
        role="radiogroup"
        fit
      />
      {props.row.proposed === null ? <Note>{t.hr.phone.lessons.nobody}</Note> : null}
      <ChoicePanel row={props.row} draft={s.draft} candidates={s.candidates} onChange={s.change} />
      <WhoIsTold choice={s.draft.choice} row={props.row} teacher={s.teacher} />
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
