import { router } from 'expo-router';
import { InsetGroup, ListRow, t } from '@ab/mobile-kit';

/** Reports have no tab: pending, sent and per-student history open from the top of Students. */
export function ReportsEntry() {
  return (
    <InsetGroup>
      <ListRow title={t.teacherNav.reports} onPress={() => router.push('/teacher/reports')} />
    </InsetGroup>
  );
}
