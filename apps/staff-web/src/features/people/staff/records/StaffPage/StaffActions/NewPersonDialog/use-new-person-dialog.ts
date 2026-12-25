import { mappedRouteForm } from '@ab/client-core';
import { staffRoutes } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t, useAppForm, usePhoneEntry } from '@ab/web-kit';
import { departments, staffWrites, useHrWrite } from '@/features/people/staff/api';
import { candidateKey } from '@/features/people/staff/records/StaffPage/StaffActions/candidates';
import { bodyOf, choiceFields, START, whoOptions } from './new-person-dialog.helpers';
import type { NewPersonDialogProps, NewPersonValues } from './NewPersonDialog.types';

const N = t.hr.newPerson;
const UNFINISHED = ['bad', 'typing'];

/** Somebody without an account by name, or a known person by their account; the file opens. */
export function useNewPersonDialog({ candidates, onClose, onOpen }: NewPersonDialogProps) {
  const entry = usePhoneEntry();
  const create = useHrWrite(staffWrites.create);
  const groups = useQuery(departments);
  /** Somebody added meanwhile leaves the list, and the form asks for a name again. */
  const candidateOf = (who: string) => candidates.find((one) => candidateKey(one) === who);
  const isPhoneUnfinished = (v: NewPersonValues) =>
    candidateOf(v.who) === undefined && UNFINISHED.includes(entry.check.state);
  const form = useAppForm(
    mappedRouteForm({
      route: staffRoutes.create,
      defaultValues: START,
      check: (v: NewPersonValues) =>
        isPhoneUnfinished(v) ? [{ path: '', message: 'invalid_length' }] : [],
      toBody: (v) => bodyOf(v, { candidate: candidateOf(v.who), phone: entry.check.e164 }),
      send: async (body) => {
        const made = await create.mutateAsync(body);
        onClose();
        onOpen(made.id);
      },
    }),
  );
  return {
    words: N,
    form,
    entry,
    who: { label: N.who, options: whoOptions(candidates) },
    keyOf: (who: string) => (candidateOf(who) === undefined ? '' : who),
    choices: choiceFields(groups.data?.items),
  };
}
