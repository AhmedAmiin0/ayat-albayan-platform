import type { StaffPaper } from '@ab/shared';

export interface OpenPaperProps {
  personId: string;
  paper: StaffPaper;
  look: 'icon' | 'text';
}
