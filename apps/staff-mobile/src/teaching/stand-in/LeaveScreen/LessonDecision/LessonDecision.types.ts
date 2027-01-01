import type { CoverRow, LeaveChoice } from '@ab/shared';
import type { FilterPill } from '@ab/mobile-kit';
import type { RescheduleFailure } from '@/teaching/reschedule/reschedule-errors';
import type { DecisionDraft } from '@/teaching/stand-in/decision.types';
import type { ToldWords } from '@/teaching/stand-in/told-words.types';
import type { Candidates } from '@/teaching/stand-in/candidates.types';

export interface LessonDecisionProps {
  timeOffId: string;
  row: CoverRow;
  place: string;
  /** `untold`: that nobody was told, in words; null when the news went out. */
  onSaved: (untold: string | null) => void;
  /** The answer never came: it may be saved. */
  onLost: () => void;
  /** Goes on without deciding; null when there is no other lesson. */
  onSkip: (() => void) | null;
}

export interface LessonDecisionView {
  names: string;
  tz: string;
  /** What to know before choosing. */
  notes: readonly string[];
  answerRequest: (() => void) | null;
  choices: FilterPill<LeaveChoice>[];
  draft: DecisionDraft;
  /** The marked pill; '' while nothing is chosen. */
  choice: LeaveChoice | '';
  choose: (choice: LeaveChoice | '') => void;
  change: (patch: Partial<DecisionDraft>) => void;
  candidates: Candidates;
  /** null while nothing is chosen. */
  told: ToldWords | null;
  failure: RescheduleFailure | null;
  ready: boolean;
  saving: boolean;
  save: () => void;
}
