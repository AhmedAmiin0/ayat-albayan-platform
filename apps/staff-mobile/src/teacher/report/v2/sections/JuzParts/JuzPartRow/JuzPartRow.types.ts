import type { Grade } from '@ab/catalog';
import type { JuzPartView } from '@/teacher/report/v2/sections/JuzParts/JuzParts.types';

export interface JuzPartRowProps {
  view: JuzPartView;
  locked: boolean;
  onGrade: (grade: Grade) => void;
  onRemove: () => void;
}
