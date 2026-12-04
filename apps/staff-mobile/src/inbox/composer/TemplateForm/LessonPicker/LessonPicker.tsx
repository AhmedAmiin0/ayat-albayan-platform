import { ErrorLine, FilterPills, t } from '@ab/mobile-kit';
import type { LessonPickerProps } from './LessonPicker.types';

/** A lesson time is never typed (rule 6): it comes from the lesson picked. */
export function LessonPicker({ items, value, onPick }: LessonPickerProps) {
  if (items.length === 0) return <ErrorLine message={t.inbox.composer.noLessons} />;
  return (
    <FilterPills
      role="radiogroup"
      accessibilityLabel={t.inbox.composer.pickLesson}
      items={items}
      value={value}
      onChange={onPick}
    />
  );
}
