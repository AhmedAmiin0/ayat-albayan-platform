import { View } from 'react-native';
import { ErrorLine, FilterPills, Note, Notice, t } from '@ab/mobile-kit';
import { pillOf } from './student-row.helpers';
import type { StudentRowProps } from './StudentRow.types';

/**
 * Every student of the lesson, how many are sent, and what became of the sends. The live region
 * stays while it is empty, so a reader hears the line that appears in it.
 */
export function StudentRow({ steps: { steps, current, pick }, lines }: StudentRowProps) {
  return (
    <View style={{ gap: 8 }}>
      <Note>{lines.count}</Note>
      <FilterPills
        items={steps.map(pillOf)}
        value={current?.id ?? null}
        onChange={pick}
        accessibilityLabel={t.reports.group.label}
        wrap
      />
      <View testID="send-status" accessibilityLiveRegion="polite">
        {lines.notice ? <Notice message={lines.notice} /> : null}
      </View>
      {lines.failed ? <ErrorLine message={lines.failed} /> : null}
    </View>
  );
}
