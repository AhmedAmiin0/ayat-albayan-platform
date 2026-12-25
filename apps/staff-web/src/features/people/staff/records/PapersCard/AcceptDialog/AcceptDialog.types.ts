import type { StaffPaper, StaffPapers } from '@ab/shared';

export interface AcceptDialogProps {
  personId: string;
  list: StaffPapers;
  paper: StaffPaper;
  onClose: () => void;
}
