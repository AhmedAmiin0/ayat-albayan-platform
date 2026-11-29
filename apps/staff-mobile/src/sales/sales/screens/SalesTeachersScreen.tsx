import {
  filterSalesTeachers,
  NO_TEACHER_FILTER,
  type SalesTeacherView,
  teacherPrograms,
} from '@ab/shared';
import { PROGRAMS } from '@ab/catalog';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  BackButton,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
  t,
  LazyList,
} from '@ab/mobile-kit';
import { useSalesTeachers } from '@/sales/sales/lib/sales-api';
import { SalesTeacherRow } from '@/sales/sales/components/SalesTeacherRow';
import { TeacherFiltersBar } from '@/sales/sales/components/TeacherFiltersBar';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';

export function SalesTeachersScreen() {
  const list = useSalesTeachers();
  const [filter, setFilter] = useState(NO_TEACHER_FILTER);
  const all = list.data ?? [];
  const shown = filterSalesTeachers(all, filter);
  const row = useCallback(({ item }: { item: SalesTeacherView }) => <SalesTeacherRow
    teacher={item} />, []);
  const emptyTitle = all.length === 0 ? t.sales.teachers.empty : t.sales.teachers.noMatch;
  const empty = <EmptyState title={emptyTitle} />;
  return (
    <Screen list>
      <ScreenHeader
        title={t.sales.teachers.title}
        size="h2"
        connecting
        count={list.data ? shown.length : undefined}
        leading={<BackButton onPress={() => router.back()} />}
      />
      {all.length > 0 ? (
        <TeacherFiltersBar
          value={filter}
          programs={teacherPrograms(all, PROGRAMS)}
          onChange={setFilter}
        />
      ) : null}
      <LazyList
        accessibilityLabel={t.sales.teachers.listLabel}
        data={shown}
        keyExtractor={(tc) => tc.id}
        renderItem={row}
        refreshing={list.isRefetching}
        onRefresh={() => void list.refetch()}
        ListEmptyComponent={
          <ListEmptySlot
            loaded={list.data !== undefined}
            failed={list.isError}
            empty={empty}
            error={<ErrorState message={t.sales.loadFailed} onRetry={() => void list.refetch()} />}
          />
        }
      />
    </Screen>
  );
}
