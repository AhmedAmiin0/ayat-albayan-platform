import { mappedRouteForm } from '@ab/client-core';
import { paperKindName, staffPaperKindRoutes, type StaffPaperKindCreate } from '@ab/shared';
import { useId } from 'react';
import { locale, t, useAppForm } from '@ab/web-kit';
import { kindWrites, useHrWrite } from '@/features/people/staff/api';
import { bodyOf, kindIssues, kindPatch, startOf } from './kind-dialog.helpers';
import type { KindDialogProps } from './KindDialog.types';

const K = t.hr.paperKinds;

/** A new kind is sent whole; of an existing one only the fields that changed, or nothing. */
export function useKindDialog({ kind, onClose }: KindDialogProps) {
  const add = useHrWrite(kindWrites.add);
  const edit = useHrWrite(kindWrites.edit);
  const form = useAppForm(
    mappedRouteForm({
      route: staffPaperKindRoutes.create,
      defaultValues: startOf(kind),
      check: kindIssues,
      codeFields: { paper_kind_name_taken: 'name_ar' },
      toBody: bodyOf,
      send: async (body) => {
        await save(body);
        onClose();
      },
    }),
  );
  async function save(body: StaffPaperKindCreate) {
    if (kind === null) return add.mutateAsync(body);
    const patch = kindPatch({ ...body, active: form.state.values.active }, kind);
    return Object.keys(patch).length > 0 ? edit.mutateAsync({ id: kind.id, patch }) : kind;
  }
  return {
    form,
    audienceName: useId(),
    title: kind ? K.edit.replace('{name}', paperKindName(kind, locale)) : K.dialog.create,
  };
}
