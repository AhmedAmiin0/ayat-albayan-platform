import type { StaffPaper } from '@ab/shared';
import type { StatusChipProps } from '@ab/mobile-kit';

export interface HeldPapersProps {
  papers: readonly StaffPaper[];
}

export interface HeldPaperRow {
  id: string;
  name: string;
  note: string;
  chip: Pick<StatusChipProps, 'tone' | 'glyph' | 'label'>;
  /** What a press does, for a screen reader. */
  hint: string;
}

export interface HeldPapersView {
  rows: readonly HeldPaperRow[];
  /** Somebody may wonder why a paper just sent is not counted yet. */
  anyWaiting: boolean;
  opening: boolean;
  problem: string | null;
  open: (id: string) => void;
}
