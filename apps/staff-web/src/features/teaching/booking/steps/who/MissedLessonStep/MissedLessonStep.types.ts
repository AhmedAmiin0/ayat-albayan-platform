import type { BookingDraft } from '@/features/teaching/booking/draft/draft';

export type MissedPatch = Partial<
  Pick<BookingDraft, 'missed' | 'durationMin' | 'teacher' | 'startsAt'>
>;

export interface MissedLessonStepProps {
  draft: Pick<BookingDraft, 'students' | 'missed' | 'tz' | 'teacher'>;
  /** Picked once the candidates load. */
  preselectId?: string | undefined;
  onChange: (patch: MissedPatch) => void;
}
