import { ScrollView } from 'react-native';
import { ErrorState } from '@ab/mobile-kit';
import { GOOGLE_GROUP } from '@/ops/values/lib/google-values';
import { groupKeys } from '@/ops/values/lib/value-groups';
import { GoogleValuesTable } from '@/ops/values/table/GoogleValuesTable';
import { ValuesTable } from '@/ops/values/table/ValuesTable';
import { ValuesLoading } from './ValuesLoading';
import type { ValuesGroupProps } from './ValuesGroup.types';

/** The chosen group's table; until the settings load, their error or a busy region. */
export function ValuesGroup({
  group,
  settings,
  isError,
  onRetry,
  canWrite,
  onOpen,
}: ValuesGroupProps) {
  if (group === GOOGLE_GROUP) return <GoogleValuesTable />;
  if (settings) {
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }}>
        <ValuesTable
          keys={groupKeys(group)}
          settings={settings}
          canWrite={canWrite}
          onOpen={onOpen}
        />
      </ScrollView>
    );
  }
  return isError ? <ErrorState onRetry={onRetry} /> : <ValuesLoading />;
}
