import { apiErrorCode, mappedRouteForm } from '@ab/client-core';
import { staffPatchSchema, staffRoutes } from '@ab/shared';
import { useAppForm, usePermissions, usePhoneEntry } from '@ab/web-kit';
import { changedFields, staffWrites, useHrWrite } from '@/features/people/staff/api';
import { useAccountChoice } from '@/features/people/staff/records/use-account-choice';
import { phoneIssues } from '@/features/people/staff/records/OwnPhoneField';
import { WHO_CODES, WHO_GONE } from '@/features/people/staff/records/WhoField';
import { EDIT_FIELDS, isLinked, keepTyped, rowOf, startOf } from './edit-staff.helpers';
import type { EditStaffDialogProps, EditValues } from './EditStaffDialog.types';
import { useKnownFile } from './use-known-file';

/**
 * Only what was changed is sent, on the version the form knows. When somebody else saved first the
 * form goes on from the file as it is now, so the next save undoes nothing of theirs.
 */
export function useEditForm({ person, onClose }: EditStaffDialogProps) {
  const { known, theirs, readAgain } = useKnownFile(person);
  const entry = usePhoneEntry(person.phone_e164 ?? '');
  const edit = useHrWrite(staffWrites.edit);
  const linked = isLinked(known);
  const { can } = usePermissions();
  /** An account opens the file to whoever signs in with it, so the server asks for this right. */
  const canTie = !linked && can('staff.papers');
  const accounts = useAccountChoice(canTie, edit);
  const editedOf = (values: EditValues) => ({
    values,
    phone: entry.check.e164,
    account: accounts.accountOf(values.who),
  });
  const isNamed = ({ who }: EditValues) => linked || accounts.accountOf(who) !== undefined;
  const ownIssues = (v: EditValues) => (isNamed(v) ? [] : phoneIssues(entry.check));

  async function send({ version, ...row }: { version: number }) {
    const changes = changedFields(row, rowOf(startOf(known), linked));
    if (Object.keys(changes).length > 0) {
      const patch = staffPatchSchema.parse({ ...changes, version });
      await edit.mutateAsync({ id: person.id, patch });
    }
    onClose();
  }
  async function goOn(error: unknown) {
    if (apiErrorCode(error) === 'changed') {
      const mine = editedOf(form.state.values);
      const next = keepTyped(mine, known, await readAgain());
      EDIT_FIELDS.forEach((name) => form.setFieldValue(name, next.values[name]));
      if (next.phone !== mine.phone) entry.setTyped(next.phone ?? '');
    }
    throw error;
  }
  const form = useAppForm(
    mappedRouteForm({
      route: staffRoutes.patch,
      defaultValues: startOf(known).values,
      codeFields: WHO_CODES,
      check: (v: EditValues) => (accounts.isGone(v.who) ? WHO_GONE : ownIssues(v)),
      toBody: (v: EditValues) => ({ ...rowOf(editedOf(v), linked), version: known.version }),
      send: (body) => send(body).catch(goOn),
    }),
  );
  /** The number the file holds itself, or the one typed for it. */
  const ownPhone = known.phone_e164 ?? entry.check.e164;
  return { form, entry, linked, theirs, accounts, canTie, ownPhone };
}
