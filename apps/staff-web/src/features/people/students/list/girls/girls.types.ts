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
    studentId: string | null;
    close: () => void;
    done: (message: string) => void;
  };
}
