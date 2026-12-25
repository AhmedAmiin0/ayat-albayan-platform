import type { StudentListItem } from '@ab/shared';

export interface ChooseWomanProps {
  girl: StudentListItem;
  onChoose: (girl: StudentListItem) => void;
}
