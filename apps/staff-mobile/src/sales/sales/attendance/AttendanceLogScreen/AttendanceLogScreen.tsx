import type { AttendanceTableRow } from '@ab/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
import {
  BackButton,
  EmptyState,
  ErrorLine,
  LazyList,
  Screen,
  ScreenHeader,
  t,
} from '@ab/mobile-kit';
import { SalesLoadScreen } from '@/sales/sales/components/SalesLoadScreen';
import { AttendanceLogHead } from '@/sales/sales/attendance/AttendanceLogHead';
import { AttendanceLogRow } from '@/sales/sales/attendance/AttendanceLogRow';
import { monthOf } from '@/sales/sales/attendance/attendance-log-text';
import { useAttendanceLogScreen } from './use-attendance-log-screen';

const keyOf = (row: AttendanceTableRow) => row.lesson_id;

/** A row with a sent report opens it for any student; no money, links or notes. */
export function AttendanceLogScreen() {
  const { cycle, month, error, log, open, pick } = useAttendanceLogScreen();
  const data = log.data;
  const renderItem = ({ item, index }: { item: AttendanceTableRow; index: number }) => (
    <AttendanceLogRow
      row={item}
      striped={index % 2 === 1}
      cycle={cycle}
      onOpen={item.report_id ? open : undefined}
    />
  );
  const title = t.sales.student.log.title;
  if (!data) {
    return <SalesLoadScreen title={title} query={log} notFound={t.sales.student.notFound} />;
  }
  return (
    <Screen>
      <ScreenHeader
        title={title}
        subtitle={monthOf(data.month)}
        leading={<BackButton onPress={() => router.back()} />}
      />
      <AttendanceLogHead data={data} month={month ?? data.month} onMonth={pick} />
      {error ? <ErrorLine message={error} /> : null}
      <LazyList
        accessibilityLabel={title}
        data={data.items}
        keyExtractor={keyOf}
        renderItem={renderItem}
        extraData={cycle}
        ListEmptyComponent={
          <View style={{ paddingHorizontal: 16 }}>
            <EmptyState title={t.sales.student.log.empty} />
          </View>
        }
      />
    </Screen>
  );
}
