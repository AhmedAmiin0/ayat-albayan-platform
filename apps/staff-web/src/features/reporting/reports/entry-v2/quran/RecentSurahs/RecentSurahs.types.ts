export interface RecentSurahsProps {
  /** The student's recent surahs (memory.recent_surahs). */
  recent: readonly number[];
  /** The surahs ticked so far; their buttons read as pressed. */
  picked: readonly number[];
  onPick: (surah: number) => void;
}
