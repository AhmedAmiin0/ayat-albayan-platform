import { StandInChoice } from '@/teaching/stand-in/StandInChoice';
import type { ChoicePanelProps } from '@/teaching/stand-in/LeaveScreen/LessonDecision/ChoicePanel/ChoicePanel.types';

/** The choice of a stand-in as a part of the decision on a lesson in a leave. */
export function StandInPanel({ row, candidates, draft, onChange }: ChoicePanelProps) {
  return (
    <StandInChoice
      row={row}
      candidates={candidates}
      suggestedId={row.proposed?.id}
      teacherId={draft.teacherId}
      onChoose={(teacherId) => onChange({ teacherId })}
    />
  );
}
