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
