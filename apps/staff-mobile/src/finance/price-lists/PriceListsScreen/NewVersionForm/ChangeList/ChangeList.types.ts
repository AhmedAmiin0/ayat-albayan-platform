export interface ChangeListProps {
  /** Each changed price as a sentence, and whether one moved more than 30 %. */
  changes: { lines: readonly string[]; big: boolean };
}
