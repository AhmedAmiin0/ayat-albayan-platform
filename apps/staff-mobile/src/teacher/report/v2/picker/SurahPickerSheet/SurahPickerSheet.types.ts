import type { SurahRange } from '@ab/shared';
import type { PickerStart } from '@/teacher/report/v2/picker/picker-state';

export interface SurahPickerSheetProps {
  title: string;
  start: PickerStart;
  recent: readonly number[];
  /** Several surahs can be ticked at once (a new part); else one surah and its range. */
  multi: boolean;
  onCancel: () => void;
  onDone: (ranges: SurahRange[]) => void;
}
