import { mappedRouteForm } from '@ab/client-core';
import { staffRoutes } from '@ab/shared';
import { useSelector } from '@tanstack/react-form';
import { t, useAppForm, usePhoneEntry } from '@ab/web-kit';
import { staffWrites, useHrWrite } from '@/features/people/staff/api';
import { losesNumber } from '@/features/people/staff/records/candidates';
import { useAccountChoice } from '@/features/people/staff/records/use-account-choice';
import { phoneIssues } from '@/features/people/staff/records/OwnPhoneField';
import { WHO_CODES, WHO_GONE } from '@/features/people/staff/records/WhoField';
import { bodyOf, START } from './new-person-dialog.helpers';
import type { NewPersonDialogProps, NewPersonValues } from './NewPersonDialog.types';

const N = t.hr.newPerson;

/** Somebody without an account by name, or a known person by their account; the file opens. */
export function useNewPersonDialog({ onClose, onOpen }: NewPersonDialogProps) {
  const entry = usePhoneEntry();
  const create = useHrWrite(staffWrites.create);
  const accounts = useAccountChoice(true, create);
  const ownIssues = ({ who }: NewPersonValues) =>
    accounts.accountOf(who) === undefined ? phoneIssues(entry.check) : [];
  const form = useAppForm(
    mappedRouteForm({
      route: staffRoutes.create,
      defaultValues: START,
      codeFields: WHO_CODES,
      check: (v: NewPersonValues) => (accounts.isGone(v.who) ? WHO_GONE : ownIssues(v)),
      toBody: (v) => bodyOf(v, { candidate: accounts.accountOf(v.who), phone: entry.check.e164 }),
      send: async (body) => {
        const made = await create.mutateAsync(body);
        onClose();
        onOpen(made.id);
      },
    }),
  );
  const account = useSelector(form.store, (s) => accounts.accountOf(s.values.who));
  /** Once somebody was chosen the question stays, also when nobody else is left to choose. */
  const wasAnswered = useSelector(form.store, () => form.getFieldMeta('who')?.isDirty === true);
  return {
    words: N,
    form,
    phone: { entry, hint: N.phoneHint },
    account,
    isAsked: wasAnswered || !accounts.isEmpty,
    who: { accounts, nobody: N.whoOwn },
    note: {
      isNamed: account !== undefined,
      isTie: account !== undefined,
      /** The number typed before the account was chosen. */
      lostNumber: losesNumber(account, entry.check.e164) ? N.numberLost : undefined,
    },
  };
}
