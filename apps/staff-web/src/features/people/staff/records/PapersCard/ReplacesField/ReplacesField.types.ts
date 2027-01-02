import type { StaffPaper } from '@ab/shared';

export interface ReplacesFieldProps {
  /** The accepted papers of the same kind; with none there is nothing to ask. */
  older: readonly StaffPaper[];
  /** The id of the one that goes; empty: none. */
  value: string;
  onChange: (value: string) => void;
}
