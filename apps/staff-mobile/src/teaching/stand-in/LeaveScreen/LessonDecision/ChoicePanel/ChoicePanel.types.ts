import type { CoverRow } from '@ab/shared';
import type { DecisionDraft } from '@/teaching/stand-in/decision.types';
import type { Candidates } from '@/teaching/stand-in/LeaveScreen/LessonDecision/use-candidates.types';

/** What a choice asks further: a teacher, or a time. */
export interface ChoicePanelProps {
  row: CoverRow;
  draft: DecisionDraft;
  candidates: Candidates;
  onChange: (patch: Partial<DecisionDraft>) => void;
}
