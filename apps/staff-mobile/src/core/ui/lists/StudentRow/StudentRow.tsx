import { studentStatusStyle } from '@ab/money';
import { router } from 'expo-router';
import { View } from 'react-native';
import { t, ListRow, StatusChip } from '@ab/mobile-kit';
import { studentNote } from './student-note';
import { StudentNote } from './StudentNote';
import type { StudentRowProps } from './StudentRow.types';

export function StudentRow({ student }: StudentRowProps) {
  const note = studentNote(student);
  return (
    <ListRow
      title={student.name}
      meta={student.code ?? undefined}
      subtitle={student.guardian_name}
      onPress={() => router.push(`/students/${student.id}`)}
      trailing={
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <StatusChip
            {...studentStatusStyle[student.status]}
            label={t.enums.studentStatus[student.status]}
            size="sm"
          />
          {note ? <StudentNote text={note} /> : null}
        </View>
      }
    />
  );
}
