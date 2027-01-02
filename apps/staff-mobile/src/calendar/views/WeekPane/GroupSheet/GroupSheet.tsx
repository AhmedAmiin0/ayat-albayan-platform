import { View } from 'react-native';
import { Sheet } from '@ab/mobile-kit';
import { CompactLessonRow, type CompactLesson } from '@/calendar/compact/CompactLessonRow';
import type { GroupSheetProps } from './GroupSheet.types';
import { useGroupSheet } from './use-group-sheet';

/** The lessons of one crowded time, one short row each; a row opens that lesson. */
export function GroupSheet<L extends CompactLesson>(props: GroupSheetProps<L>) {
  const g = useGroupSheet(props);
  return (
    <Sheet
      open={g.open}
      onClose={props.onClose}
      testID="calendar-group-sheet"
      label={g.title}
      title={g.title}
      scroll
    >
      <View>
        {g.lessons.map((lesson) => (
          <CompactLessonRow
            key={lesson.id}
            lesson={lesson}
            onOpen={props.onOpen}
            word={props.word}
            dated
          />
        ))}
      </View>
    </Sheet>
  );
}
