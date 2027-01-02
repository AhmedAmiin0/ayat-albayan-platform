import type { CoverRow } from '@ab/shared';
import { useState } from 'react';
import { isRowChanged, type StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';
import { isSent } from './row-outcome';
import type { useSaveDecisions } from './use-save-decisions';

/** A sheet open over one lesson: its new time, or its stand-in. */
interface OpenSheet {
  kind: 'time' | 'teacher';
  row: CoverRow;
}

interface RowSheetsInput {
  pick: (row: CoverRow, person: StandInPerson) => void;
  save: ReturnType<typeof useSaveDecisions>;
}

export function useRowSheets({ pick, save }: RowSheetsInput) {
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [moved, setMoved] = useState<string | null>(null);
  const close = () => setSheet(null);
  return {
    sheet,
    close,
    openTime: (row: CoverRow) => setSheet({ kind: 'time', row }),
    openTeacher: (row: CoverRow) => setSheet({ kind: 'teacher', row }),
    onPerson: (row: CoverRow, person: StandInPerson) => {
      close();
      // The list of teachers may have been open since before the row was sent.
      if (isSent(save.outcomes[row.lesson.id])) return;
      pick(row, person);
      save.clear(row.lesson.id);
    },
    moved,
    clearMoved: () => setMoved(null),
    onMoved: (message: string) => {
      setMoved(message);
      close();
    },
    onUntold: (row: CoverRow) => {
      close();
      save.movedUntold(row);
    },
    /** What the sheet can still mend stays in the sheet. */
    onRefused: (row: CoverRow, error: unknown) => {
      if (!isRowChanged(error)) return;
      close();
      save.refuse(row, error);
    },
  };
}
