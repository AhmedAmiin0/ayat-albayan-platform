import { router } from 'expo-router';
import { ListRow, StatusChip, t } from '@ab/mobile-kit';
import { useLeaveLessonsRow } from './use-leave-lessons-row';

/** Lessons inside a leave, with how many wait; the screen draws it only while the part is on. */
export function LeaveLessonsRow() {
  const { left, label } = useLeaveLessonsRow();
  return (
    <ListRow
      title={t.hr.phone.lessons.title}
      trailing={left === 0 ? null : <StatusChip tone="act" glyph="half" label={String(left)} />}
      accessibilityLabel={label}
      onPress={() => router.push('/more/leave-lessons')}
    />
  );
}
