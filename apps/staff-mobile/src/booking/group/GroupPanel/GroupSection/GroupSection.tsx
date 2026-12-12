import { View } from 'react-native';
import { t, Button, ListRow, Note, space } from '@ab/mobile-kit';
import { SearchField } from '@/core/ui/form/SearchField';
import { GroupResults } from './GroupResults';
import type { GroupSectionProps } from './GroupSection.types';
import { useGroupSection } from './use-group-section';

export function GroupSection({ chatPhone, members, onAdd, onRemove }: GroupSectionProps) {
  const { search, setSearch } = useGroupSection();
  return (
    <View style={{ gap: space[3] }}>
      <Note>{t.booking.groupHint}</Note>
      {members.map((m) => (
        <ListRow
          key={m.id}
          title={m.name}
          meta={m.code ?? undefined}
          subtitle={`${t.booking.otherFamily} · ${m.guardianName}`}
          trailing={
            <Button
              variant="secondary"
              label={t.booking.removeFromLesson}
              accessibilityLabel={`${t.booking.removeFromLesson} — ${m.name}`}
              onPress={() => onRemove(m.id)}
            />
          }
        />
      ))}
      <SearchField compact label={t.booking.searchStudents} onSearch={setSearch} />
      {search ? (
        <GroupResults search={search} chatPhone={chatPhone} members={members} onAdd={onAdd} />
      ) : null}
    </View>
  );
}
