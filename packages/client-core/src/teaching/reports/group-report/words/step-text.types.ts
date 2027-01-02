import type { PluralForm } from '@ab/core';

/** A line by the number of names in it. */
export type NameForms = Readonly<Record<PluralForm, string>>;

/** How names are put together: two with «and», more in a list. */
export interface NameWords {
  /** «{first}», «{second}». */
  pair: string;
  separator: string;
}

/** `t.reports.group`, the list separator and the app's own way to write a moment. */
export interface StepText {
  words: {
    count: string;
    received: string;
    receivedUntil: string;
    allSent: string;
    pair: string;
    left: NameForms;
    failedLine: NameForms;
    failedEdit: NameForms;
    leave: {
      title: NameForms;
      body: NameForms;
      stay: NameForms;
      leave: string;
      editTitle: string;
      editBody: NameForms;
      editStay: string;
      /** Only refused first sends are missing: what is written is still in the form. */
      failedStay: string;
    };
  };
  separator: string;
  when: (at: Date) => string;
}

export interface LeaveWords {
  title: string;
  body: string;
  stay: string;
  leave: string;
}

export interface StepLines {
  count: string;
  /** After a send; '' before one. */
  notice: string;
  /** Whose send was refused; null while none was. */
  failed: string | null;
  leave: LeaveWords;
}
