import { apiErrorCode, mappedRouteForm } from '@ab/client-core';
import { staffPatchSchema, staffRoutes } from '@ab/shared';
import { useAppForm, usePhoneEntry } from '@ab/web-kit';
import { changedFields, staffWrites, useHrWrite } from '@/features/people/staff/api';
import {
  EDIT_FIELDS,
  isLinked,
  keepTyped,
  phoneIssues,
  rowOf,
  startOf,
} from './edit-staff.helpers';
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
  const editedOf = (values: EditValues) => ({ values, phone: entry.check.e164 });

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
      const next = keepTyped(editedOf(form.state.values), known, await readAgain());
      EDIT_FIELDS.forEach((name) => form.setFieldValue(name, next.values[name]));
      entry.setTyped(next.phone ?? '');
    }
    throw error;
  }
  const form = useAppForm(
    mappedRouteForm({
      route: staffRoutes.patch,
      defaultValues: startOf(known).values,
      check: () => (linked ? [] : phoneIssues(entry.check)),
      toBody: (v: EditValues) => ({ ...rowOf(editedOf(v), linked), version: known.version }),
      send: (body) => send(body).catch(goOn),
    }),
  );
  return { form, entry, linked, theirs };
}
