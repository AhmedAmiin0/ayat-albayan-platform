import type { CalendarGroup } from '@ab/mobile-kit';
import type { OwnWord } from '@/calendar/views/calendar-text.types';
import type { CompactLesson } from '@/calendar/compact/CompactLessonRow';

export interface GroupSheetProps<L extends CompactLesson> {
  group: CalendarGroup<L> | null;
  onClose: () => void;
  onOpen: (lesson: L) => void;
  word?: OwnWord<L> | undefined;
}
