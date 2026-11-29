import { FormAlert, ListSkeleton, TabPanel, Tabs, t } from '@ab/web-kit';
import { TeacherDialog } from '@/features/people/teachers/form/TeacherDialog';
import { TeacherHead } from './TeacherHead';
import { TeacherTabPanel } from './TeacherTabPanel';
import type { TeacherDetailPageProps } from './TeacherDetailPage.types';
import { TEACHER_TABS_ID } from './teacher-tabs';
import { useTeacherDetailPage } from './use-teacher-detail-page';

/** R-TCH-01, R-TCH-02: the head above one tab at a time, kept in ?tab=. */
export function TeacherDetailPage(props: TeacherDetailPageProps) {
  const v = useTeacherDetailPage(props);
  if (v.teacher.isError) return <FormAlert>{t.common.notFound}</FormAlert>;
  if (!v.teacher.data) return <ListSkeleton />;
  const data = v.teacher.data;
  return (
    <>
      <TeacherHead teacher={data} onEdit={v.edit} />
      <Tabs
        label={t.teachers.profile}
        tabs={v.tabs}
        value={props.tab}
        onChange={props.onTab}
        idPrefix={TEACHER_TABS_ID}
      />
      <TabPanel idPrefix={TEACHER_TABS_ID} value={props.tab}>
        <TeacherTabPanel teacher={data} tab={props.tab} />
      </TabPanel>
      {v.editing && <TeacherDialog teacher={data} onClose={v.close} />}
    </>
  );
}
