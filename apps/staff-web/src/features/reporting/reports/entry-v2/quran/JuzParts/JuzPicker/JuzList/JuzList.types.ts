import type { JuzChoice } from '@/features/reporting/reports/entry-v2/quran/JuzParts/JuzPicker/JuzPicker.types';

export interface JuzListProps {
  choices: readonly JuzChoice[];
  onToggle: (juz: number) => void;
}
