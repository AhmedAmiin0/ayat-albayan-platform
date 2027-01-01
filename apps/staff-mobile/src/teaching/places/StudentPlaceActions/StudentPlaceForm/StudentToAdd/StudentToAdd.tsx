import { View } from 'react-native';
import { Button, ListRow, space, t } from '@ab/mobile-kit';
import { GroupResults } from '@/booking';
import { SearchField } from '@/core/ui/form/SearchField';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import type { StudentToAddProps } from './StudentToAdd.types';
import { useStudentToAdd } from './use-student-to-add';

/** The booking's own search of its group step. */
export function StudentToAdd(props: StudentToAddProps) {
  const { search, setSearch, members, family } = useStudentToAdd(props);
  const { student, onPick } = props;
  if (student)
    return (
      <ListRow
        title={student.name}
        meta={student.code ?? undefined}
        trailing={
          <Button
            variant="secondary"
            label={t.lessons.place.pickOther}
            onPress={() => onPick(null)}
          />
        }
      />
    );
  return (
    <View style={{ gap: space[3] }}>
      <SectionLabel>{t.lessons.place.pick}</SectionLabel>
      <SearchField compact label={t.booking.searchStudents} onSearch={setSearch} />
      {search ? (
        <GroupResults search={search} chatPhone={family} members={members} onAdd={onPick} />
      ) : null}
    </View>
  );
}
