import type { SurahRange } from '@ab/shared';
import type { PickerStart } from '@/teacher/report/v2/picker/picker-state';

export interface SurahPickerSheetProps {
  title: string;
  start: PickerStart;
  recent: readonly number[];
  /** Surah parts the form can still take from this pick; more ticked than this are dropped. */
  room: number;
  onCancel: () => void;
  onDone: (ranges: SurahRange[]) => void;
}
