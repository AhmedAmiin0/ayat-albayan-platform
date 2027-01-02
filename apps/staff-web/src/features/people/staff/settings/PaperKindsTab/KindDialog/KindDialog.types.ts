import type { PaperAudience, StaffPaperKind } from '@ab/shared';

export interface KindDialogProps {
  /** null: a new kind. */
  kind: StaffPaperKind | null;
  onClose: () => void;
}

/** The form's values, named as the body's fields; the two numbers are held as typed. */
export interface KindValues {
  name_ar: string;
  name_en: string;
  audience: PaperAudience;
  required: boolean;
  remind_days: string;
  keep_months: string;
  active: boolean;
}
