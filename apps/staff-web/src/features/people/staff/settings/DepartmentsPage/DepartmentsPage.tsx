import { Button, Cartouche, HeadActions, Icon, PageHead, t } from '@ab/web-kit';
import { HrOff } from '@/features/people/staff/HrOff';
import { DepartmentsTab } from '@/features/people/staff/settings/DepartmentsTab';
import { useDepartmentsPage } from './use-departments-page';

/** /admin/staff/departments: the settings' own table, for whoever has no right to the settings. */
export function DepartmentsPage() {
  const { readable, onAdd, adding, onAdded } = useDepartmentsPage();
  if (!readable) return <HrOff />;
  return (
    <>
      <PageHead>
        <Cartouche>{t.hr.departments.caption}</Cartouche>
        {onAdd && (
          <HeadActions
            primary={
              <Button onClick={onAdd}>
                <Icon name="plus" />
                {t.hr.departments.add}
              </Button>
            }
          />
        )}
      </PageHead>
      <DepartmentsTab adding={adding} onAdded={onAdded} />
    </>
  );
}
