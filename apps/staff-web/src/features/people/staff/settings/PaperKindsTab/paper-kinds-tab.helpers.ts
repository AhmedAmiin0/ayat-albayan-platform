import type { StaffPaperKind } from '@ab/shared';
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

export const hasNoKinds = ({ items }: { items: readonly StaffPaperKind[] }): boolean =>
  items.length === 0;
