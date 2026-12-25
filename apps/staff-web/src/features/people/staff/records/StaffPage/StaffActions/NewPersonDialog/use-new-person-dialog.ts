import { mappedRouteForm } from '@ab/client-core';
import { staffRoutes } from '@ab/shared';
import { t, useAppForm, usePhoneEntry } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import { useStaffCandidates } from '@/features/people/staff/records/use-staff-candidates';
import { bodyOf, START } from './new-person-dialog.helpers';
import type { NewPersonDialogProps, NewPersonValues } from './NewPersonDialog.types';

const N = t.hr.newPerson;
const UNFINISHED = ['bad', 'typing'];

/** Somebody without an account by name, or a known person by their account; the file opens. */
export function useNewPersonDialog({ onClose, onOpen }: NewPersonDialogProps) {
  const entry = usePhoneEntry();
  const create = useHrWrite(staffWrites.create);
  /** Somebody added meanwhile leaves the list, and the form asks for a name again. */
  const accounts = useStaffCandidates(true);
  const isPhoneUnfinished = (v: NewPersonValues) =>
    accounts.chosen(v.who) === undefined && UNFINISHED.includes(entry.check.state);
  const form = useAppForm(
    mappedRouteForm({
      route: staffRoutes.create,
      defaultValues: START,
      check: (v: NewPersonValues) =>
        isPhoneUnfinished(v) ? [{ path: '', message: 'invalid_length' }] : [],
      toBody: (v) => bodyOf(v, { candidate: accounts.chosen(v.who), phone: entry.check.e164 }),
      send: async (body) => {
        const made = await create.mutateAsync(body);
        onClose();
        onOpen(made.id);
      },
    }),
  );
  return { words: N, form, entry, accounts, who: { accounts, nobody: N.whoOwn } };
}
