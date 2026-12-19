import type { PluralForm } from '@ab/core';

/** The words the crm inbox helpers need, from the app's i18n bundle (crm.inbox). */
export interface CrmInboxWords {
  tabs: { all: string; unassigned: string; mine: string; students: string };
  actions: { assignedTo: string; assignedToMe: string };
  screen: {
    claimTaken: string;
    claimTakenSomeone: string;
    statusRefused: string;
    writeFailed: string;
  };
}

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
