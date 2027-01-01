import type { RefObject } from 'react';
import type { StudentListItem, StudentListPageView } from '@ab/shared';

/** What a page of GET /students says about the girls and how many it found. */
export type ListAnswer = Partial<Pick<StudentListPageView, 'girls_with_man' | 'total'>> | undefined;

/** The girls' own cells in the table; absent while the filter is off. */
export interface GirlsColumn {
  /** Absent for who may not change a teacher. */
  onChoose?: ((girl: StudentListItem) => void) | undefined;
}

export interface GirlsOnPage {
  column: GirlsColumn | undefined;
  dialog: {
    /** The girl whose change of teacher is open. */
    girl: StudentListItem | null;
    close: () => void;
    done: (message: string) => void;
    /** No course of hers is left to move: her teacher is chosen in her file. */
    openFile: () => void;
  };
  /** Takes the focus when what had it leaves the page. */
  place: RefObject<HTMLDivElement | null>;
}
