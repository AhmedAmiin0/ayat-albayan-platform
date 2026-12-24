import { t } from '@ab/web-kit';

const C = t.hr.paperKinds.columns;

export const KIND_HEADS = [
  { label: C.name },
  { label: C.audience },
  { label: C.required },
  { label: C.reminders },
  { label: C.keep },
  { label: C.edit, hidden: true },
];
