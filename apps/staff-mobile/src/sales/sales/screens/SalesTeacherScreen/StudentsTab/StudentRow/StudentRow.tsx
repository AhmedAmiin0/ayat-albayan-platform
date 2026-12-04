import { studentStatusStyle } from '@ab/money';
import { ListRow, StatusChip, t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { nextLessonLine } from '@/sales/sales/lib/sales-text';
import type { StudentRowProps } from './StudentRow.types';

export function StudentRow({ item, cycle, tz, onOpen }: StudentRowProps) {
  return (
    <ListRow
      onPress={() => onOpen(item.id)}
      accessibilityHint={t.sales.allStudents.detailsHint}
      title={item.name}
      meta={item.code}
      subtitle={t.enums.program[item.program]}
      tags={<Note>{nextLessonLine(item, cycle, tz)}</Note>}
      trailing={
        <StatusChip
          {...studentStatusStyle[item.status]}
          size="sm"
          label={t.enums.studentStatus[item.status]}
        />
      }
    />
  );
}
