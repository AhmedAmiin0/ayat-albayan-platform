import type { TeacherEarningView } from '@ab/money';
import type { Scope } from '@/features/finance/teacher-earnings/api';

type Picked = ReadonlyMap<string, TeacherEarningView>;
type OnSelected = (next: Map<string, TeacherEarningView>) => void;

export interface SessionsPanelProps {
  scope: Scope;
  /** Admin only: the ticked sessions (kept across pages and filters). */
  selected?: Picked;
  onSelected?: OnSelected;
}

export interface PickInput {
  selected?: Picked;
  onSelected?: OnSelected;
  rows: TeacherEarningView[];
}
