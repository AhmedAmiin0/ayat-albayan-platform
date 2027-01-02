export interface EmptyLineProps {
  /** none while the first page reads; mine: nobody under mine; stage: an empty stage. */
  kind: 'none' | 'mine' | 'stage';
  onShowAll: () => void;
  /** An empty stage's words; deals have their own. */
  stageWords?: string;
}
