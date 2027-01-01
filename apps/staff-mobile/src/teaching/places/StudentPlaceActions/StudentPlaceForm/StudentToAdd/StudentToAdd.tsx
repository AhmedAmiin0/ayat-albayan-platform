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
  if (props.student)
    return (
      <ListRow
        title={props.student.name}
        meta={props.student.code ?? undefined}
        trailing={
          <Button
            variant="secondary"
            label={t.lessons.place.pickOther}
            disabled={props.isHeld}
            onPress={() => props.onPick(null)}
          />
        }
      />
    );
  return (
    <View style={{ gap: space[3] }}>
      <SectionLabel>{t.lessons.place.pick}</SectionLabel>
      <SearchField compact label={t.booking.searchStudents} onSearch={setSearch} />
      {search ? (
        <GroupResults
          search={search}
          chatPhone={family}
          members={members}
          already={t.lessons.place.already}
          onAdd={props.onPick}
        />
      ) : null}
    </View>
  );
}
