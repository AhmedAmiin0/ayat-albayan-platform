import type { BookingDraft } from '@/features/teaching/booking/draft/draft';

export interface TeacherFiltersProps {
  draft: Pick<BookingDraft, 'program' | 'genderPref'>;
  /** Off where only women may teach: there is nothing to choose. */
  showsGender: boolean;
  onChange: (patch: Partial<Pick<BookingDraft, 'program' | 'genderPref' | 'teacher'>>) => void;
}
