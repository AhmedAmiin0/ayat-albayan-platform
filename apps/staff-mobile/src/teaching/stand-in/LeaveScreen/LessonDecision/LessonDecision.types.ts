import type { CoverRow, LeaveChoice } from '@ab/shared';
import type { FilterPill } from '@ab/mobile-kit';
import type { RescheduleFailure } from '@/teaching/reschedule/reschedule-errors';
import type { DecisionDraft } from '@/teaching/stand-in/decision.types';
import type { Candidates } from './use-candidates.types';

export interface LessonDecisionProps {
  timeOffId: string;
  row: CoverRow;
  place: string;
  onSaved: () => void;
  /** Goes on without deciding; null when there is no other lesson. */
  onSkip: (() => void) | null;
}

export interface LessonDecisionView {
  names: string;
  tz: string;
  asked: string | null;
  choices: FilterPill<LeaveChoice>[];
  draft: DecisionDraft;
  change: (patch: Partial<DecisionDraft>) => void;
  candidates: Candidates;
  /** The chosen stand-in's name, while that teacher is still on the list. */
  teacher: string | null;
  failure: RescheduleFailure | null;
  ready: boolean;
  saving: boolean;
  save: () => void;
}
