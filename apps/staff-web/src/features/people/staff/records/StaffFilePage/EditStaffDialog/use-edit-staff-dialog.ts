import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { t } from '@ab/web-kit';
import { departments, HR_ERROR_TEXT } from '@/features/people/staff/api';
import {
  departmentOptions,
  RESIDENCE_OPTIONS,
  WORK_OPTIONS,
} from '@/features/people/staff/records/person-fields';
import { changedText } from './edit-staff.helpers';
import type { EditStaffDialogProps } from './EditStaffDialog.types';
import { useEditForm } from './use-edit-form';

const E = t.hr.file.edit;
const N = t.hr.newPerson;

export function useEditStaffDialog(props: EditStaffDialogProps) {
  const { theirs, ...edit } = useEditForm(props);
  const groups = useQuery(departments);
  const { person } = props;
  return {
    ...edit,
    title: E.title.replace('{name}', person.name),
    messages: { changed: changedText(theirs) },
    name: { label: N.name, maxLength: 120, messages: HR_ERROR_TEXT, required: true },
    phone: { label: N.phone, hint: N.phoneHint },
    department: {
      label: N.department,
      options: departmentOptions(groups.data?.items, person.department),
    },
    work: { label: N.workKind, options: WORK_OPTIONS },
    residence: { name: useId(), legend: t.hr.file.residence, options: RESIDENCE_OPTIONS },
  };
}
