import { Button, Cartouche, FormAlert, Icon, PageHead, Pager, Toast, t } from '@ab/web-kit';
import { BulkAssign } from '@/features/people/assistants';
import { CreateStudentDialog } from '@/features/people/students/create/CreateStudentDialog';
import { StudentsTable } from './StudentsTable';
import type { StudentsPageProps } from './StudentsPage.types';
import { useStudentsPage } from './use-students-page';

export function StudentsPage(props: StudentsPageProps) {
  const v = useStudentsPage(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.students.title}</Cartouche>
        {v.countText && <span className="text-sm text-ink-3 tabular-nums">{v.countText}</span>}
        <div className="ms-auto flex gap-2.5 max-sm:w-full max-sm:[&>*]:flex-1">
          <BulkAssign pick={v.pick} onDone={v.setNotice} />
          <Button onClick={v.startAdd}>
            <Icon name="plus" />
            {t.students.add}
          </Button>
        </div>
      </PageHead>
      {v.state.failed && (
        <FormAlert className="mb-3">
          {t.common.loadFailed}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={v.retry}>
            {t.common.retry}
          </Button>
        </FormAlert>
      )}
      <StudentsTable v={v} onOpen={props.onOpen} />
      {v.data && (
        <Pager page={v.page} total={v.data.total} pageSize={v.data.pageSize} onPage={v.onPage} />
      )}
      {v.adding && <CreateStudentDialog onClose={v.stopAdd} onDone={v.added} />}
      {/* Keyed so the merge toast gets its own full 10 s after the register one (journey 6). */}
      {v.notice && (
        <Toast key={v.notice} message={v.notice} duration={10_000} onDismiss={v.dismiss} />
      )}
    </>
  );
}
