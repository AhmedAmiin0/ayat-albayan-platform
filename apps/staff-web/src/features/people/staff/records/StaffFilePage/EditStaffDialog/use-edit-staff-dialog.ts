import { useSelector } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { t } from '@ab/web-kit';
import { departments, HR_ERROR_TEXT } from '@/features/people/staff/api';
import { losesNumber } from '@/features/people/staff/records/candidates';
import { RESIDENCE_OPTIONS, WORK_OPTIONS } from '@/features/people/staff/records/person-fields';
import { changedText, leaderHint, needsRightText } from './edit-staff.helpers';
import type { EditStaffDialogProps } from './EditStaffDialog.types';
import { useEditForm } from './use-edit-form';

const E = t.hr.file.edit;
const N = t.hr.newPerson;

export function useEditStaffDialog(props: EditStaffDialogProps) {
  const { theirs, linked, accounts, ownPhone, entry, ...edit } = useEditForm(props);
  const groups = useQuery(departments);
  const { person } = props;
  const departmentId = useSelector(edit.form.store, (s) => s.values.department_id);
  const account = useSelector(edit.form.store, (s) => accounts.accountOf(s.values.who));
  const department = groups.data?.items.find(({ id }) => id === departmentId);
  /** The account the file has, or the one just chosen, brings the name and the number. */
  const isNamed = linked || account !== undefined;
  return {
    ...edit,
    isNamed,
    note: {
      isNamed,
      isTie: account !== undefined,
      lostNumber: losesNumber(account, ownPhone) ? E.numberLost : undefined,
      needsRight: linked || edit.canTie ? undefined : needsRightText(),
    },
    who: { accounts, nobody: E.noAccount },
    title: E.title.replace('{name}', person.name),
    messages: { changed: changedText(theirs) },
    name: { label: N.name, maxLength: 120, messages: HR_ERROR_TEXT, required: true },
    phone: { entry, hint: N.phoneHint },
    leader: {
      legend: t.hr.list.columns.manager,
      hint: leaderHint(person.id, department),
      exceptId: person.id,
    },
    work: { label: N.workKind, options: WORK_OPTIONS },
    residence: { name: useId(), legend: t.hr.file.residence, options: RESIDENCE_OPTIONS },
  };
}
