import { EmptyState, LazyList, t } from '@ab/mobile-kit';
import { SalesTeacherHeader } from '@/sales/sales/components/SalesTeacherHeader';
import { StudentRow } from './StudentRow';
import type { StudentsTabProps } from './StudentsTab.types';

export function StudentsTab(p: StudentsTabProps) {
  return (
    <LazyList
      accessibilityLabel={t.sales.mobile.studentsOf.replace('{name}', p.name)}
      data={p.rows}
      ListHeaderComponent={
        <SalesTeacherHeader teacher={p.teacher} kind={p.kind} onKind={p.onKind} />
      }
      keyExtractor={(s) => s.id}
      renderItem={({ item }) => (
        <StudentRow item={item} cycle={p.cycle} tz={p.tz} onOpen={p.onOpen} />
      )}
      tabBar={false}
      endSpace={24}
      extraData={p.cycle}
      ListEmptyComponent={<EmptyState title={p.emptyTitle} />}
    />
  );
}
