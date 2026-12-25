import { mappedRouteForm } from '@ab/client-core';
import { staffDepartmentRoutes, type StaffDepartmentCreate } from '@ab/shared';
import { t, useAppForm } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import { bodyOf, departmentPatch, startOf } from './department-dialog.helpers';
import type { DepartmentDialogProps } from './DepartmentDialog.types';

const G = t.hr.departments;

/** A new department is sent whole; of an existing one only what changed, or nothing. */
export function useDepartmentDialog({ department, onClose }: DepartmentDialogProps) {
  const add = useHrWrite(staffWrites.addDepartment);
  const edit = useHrWrite(staffWrites.editDepartment);
  const form = useAppForm(
    mappedRouteForm({
      route: staffDepartmentRoutes.create,
      defaultValues: startOf(department),
      codeFields: { department_name_taken: 'name' },
      toBody: bodyOf,
      send: async (body) => {
        await save(body);
        onClose();
      },
    }),
  );
  async function save(body: StaffDepartmentCreate) {
    if (department === null) return add.mutateAsync(body);
    const patch = departmentPatch({ ...body, active: form.state.values.active }, department);
    const hasChange = Object.keys(patch).length > 0;
    return hasChange ? edit.mutateAsync({ id: department.id, patch }) : department;
  }
  return {
    words: G.dialog,
    form,
    title: department ? G.edit.replace('{name}', department.name) : G.add,
  };
}
