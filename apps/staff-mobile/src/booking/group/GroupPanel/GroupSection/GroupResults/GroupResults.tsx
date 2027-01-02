import { View } from 'react-native';
import { t, Button, ErrorState, ListRow, Note, space } from '@ab/mobile-kit';
import type { GroupResultsProps } from './GroupResults.types';
import { useGroupResults } from './use-group-results';

/** Only other families' children, each with its add-to-lesson button. */
export function GroupResults(props: GroupResultsProps) {
  const r = useGroupResults(props);
  return (
    <View style={{ gap: space[2] }}>
      {r.loading ? <Note>{t.common.loading}</Note> : null}
      {r.failed ? <ErrorState onRetry={r.retry} /> : null}
      {r.empty ? <Note>{t.common.notFound}</Note> : null}
      {r.rows.map((row) => (
        <ListRow
          key={row.id}
          title={row.name}
          meta={row.code ?? undefined}
          subtitle={row.guardian_name}
          trailing={
            <Button
              variant="secondary"
              label={t.booking.addToLesson}
              accessibilityLabel={`${t.booking.addToLesson} — ${row.name}`}
              onPress={() => r.add(row)}
            />
          }
        />
      ))}
      {r.added.map((row) => (
        <ListRow
          key={row.id}
          title={row.name}
          meta={row.code ?? undefined}
          subtitle={props.already}
        />
      ))}
    </View>
  );
}
