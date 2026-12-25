import { ErrorLine, FormLabel, t } from '@ab/mobile-kit';
import { LessonSlotPicker } from '@/teaching/reschedule/LessonSlotPicker';
import { familyTz, lessonDuration } from '@/teaching/reschedule/reschedule-body';
import type { ChoicePanelProps } from '@/teaching/stand-in/LeaveScreen/LessonDecision/ChoicePanel/ChoicePanel.types';

/** The free hours of the lesson's own teacher, as today's move sheet offers them. */
export function MoveChoice({ row: { lesson }, draft, onChange }: ChoicePanelProps) {
  const durationMin = lessonDuration(lesson);
  if (durationMin === null) return <ErrorLine message={t.reschedule.badDuration} />;
  return (
    <>
      <FormLabel>{t.hr.phone.lessons.newTime}</FormLabel>
      <LessonSlotPicker
        lesson={lesson}
        durationMin={durationMin}
        tz={familyTz(lesson)}
        value={draft.startsAt}
        onPick={(startsAt) => onChange({ startsAt })}
      />
    </>
  );
}
