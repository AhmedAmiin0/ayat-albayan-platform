export interface RecentSurahsProps {
  /** The student's recent surahs (memory.recent_surahs). */
  recent: readonly number[];
  onPick: (surah: number) => void;
}
