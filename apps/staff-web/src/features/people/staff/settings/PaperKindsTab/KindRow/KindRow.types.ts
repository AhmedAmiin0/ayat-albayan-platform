import type { StaffPaperKind } from '@ab/shared';

export interface KindRowProps {
  kind: StaffPaperKind;
  /** settings.write: without it the switch cannot be pressed and nothing is edited. */
  canWrite: boolean;
  /** What the switch shows: the state being saved, else the stored one. */
  isRequired: (kind: StaffPaperKind) => boolean;
  onRequire: (kind: StaffPaperKind, required: boolean) => void;
  /** Why «required» was not saved the last time; null while there is nothing to say. */
  error: string | null;
  onEdit: (kind: StaffPaperKind) => void;
}
