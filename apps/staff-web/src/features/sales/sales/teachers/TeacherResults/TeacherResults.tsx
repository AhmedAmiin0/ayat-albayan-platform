import { PROGRAMS } from '@ab/catalog';
import { Button, EmptyState, t } from '@ab/web-kit';
import { TeacherFilters } from '@/features/sales/sales/teachers/TeacherFilters';
import {
  filterTeachers,
  isFiltered,
  NO_FILTER,
  programsOf,
} from '@/features/sales/sales/teachers/teacher-view';
import { TeacherListItem } from '@/features/sales/sales/teachers/TeacherListItem';
import type { TeacherResultsProps } from './TeacherResults.types';

/** The filters over the loaded teachers, then the ones that match or why none do. */
export function TeacherResults({ all, filter, onFilter, openId, onOpen }: TeacherResultsProps) {
  const shown = filterTeachers(all, filter);
  return (
    <>
      <TeacherFilters value={filter} programs={programsOf(all, PROGRAMS)} onChange={onFilter} />
      {shown.length === 0 ? (
        <EmptyState
          title={t.sales.teachers.noMatch}
          action={
            isFiltered(filter) && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onFilter(NO_FILTER)}
              >
                {t.sales.teachers.clearFilters}
              </Button>
            )
          }
        >
          {t.sales.teachers.noMatchHint}
        </EmptyState>
      ) : (
        <ul aria-label={t.sales.teachers.listLabel} className="border-t border-rule">
          {shown.map((tc) => (
            <TeacherListItem
              key={tc.id}
              teacher={tc}
              selected={tc.id === openId}
              onSelect={onOpen}
            />
          ))}
        </ul>
      )}
    </>
  );
}
