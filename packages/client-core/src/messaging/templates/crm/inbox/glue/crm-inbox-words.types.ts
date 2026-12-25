import type { PluralForm } from '@ab/core';
import type { CrmInboxState } from '@ab/shared';

/** The words the crm inbox helpers need, from the app's i18n bundle (crm.inbox). */
export interface CrmInboxWords {
  tabs: { all: string; unassigned: string; mine: string; students: string };
  actions: { assignedTo: string; assignedToMe: string; assignedToColleague: string };
  screen: {
    claimTaken: string;
    claimTakenSomeone: string;
    statusRefused: string;
    writeFailed: string;
  };
}

/** Who has a chat; `held`: a colleague, whom the api does not name to a teacher. */
export type CrmHolder = Pick<CrmInboxState, 'assignee' | 'held'>;

type CountForms = Readonly<Record<PluralForm, string>>;

/** crm.inbox.window: the sentences and the count forms of hours and minutes. */
export interface CrmWindowWords {
  open: string;
  chip: string;
  hours: CountForms;
  minutes: CountForms;
}

export interface CrmWindowLeft {
  hoursLeft: number;
  minutesLeft: number;
}
