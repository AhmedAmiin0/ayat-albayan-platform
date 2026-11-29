import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Button,
  Cartouche,
  EmptyState,
  FormAlert,
  PageHead,
  ListSkeleton,
  Drawer,
  t,
  teacherLabel,
} from '@ab/web-kit';
import { salesTeachersQuery } from '@/features/sales/sales/academy-api';
import { TeacherDetail } from './TeacherDetail';
import { NO_FILTER } from './teacher-view';
import { TeacherResults } from './TeacherResults';

/** Read-only, no pay, rates or phone; the teacher's fixed meeting link is the one exception. */
export function SalesTeachers() {
  const query = useQuery(salesTeachersQuery);
  const [filter, setFilter] = useState(NO_FILTER);
  const [openId, setOpenId] = useState<string | null>(null);
  const all = query.data ?? [];
  const open = all.find((tc) => tc.id === openId);
  return (
    <>
      <PageHead>
        <Cartouche>{t.sales.teachers.title}</Cartouche>
      </PageHead>
      {query.isPending && <ListSkeleton />}
      {query.isError && (
        <FormAlert>
          {t.sales.loadFailed}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={() => void query.refetch()}>
            {t.sales.retry}
          </Button>
        </FormAlert>
      )}
      {query.data?.length === 0 && (
        <EmptyState title={t.sales.teachers.empty}>{t.sales.teachers.emptyHint}</EmptyState>
      )}
      {all.length > 0 && (
        <TeacherResults
          all={all}
          filter={filter}
          onFilter={setFilter}
          openId={openId}
          onOpen={setOpenId}
        />
      )}
      {open && (
        <Drawer
          title={t.sales.teachers.detailTitle.replace(
            '{name}',
            teacherLabel({ display_name_ar: open.name, display_name_en: open.name_en }),
          )}
          onClose={() => setOpenId(null)}
        >
          <TeacherDetail key={open.id} teacher={open} />
        </Drawer>
      )}
    </>
  );
}
