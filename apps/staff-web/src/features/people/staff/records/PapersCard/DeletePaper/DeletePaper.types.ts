import type { StaffPaper } from '@ab/shared';

export interface DeletePaperProps {
  personId: string;
  paper: StaffPaper;
  onClose: () => void;
}
