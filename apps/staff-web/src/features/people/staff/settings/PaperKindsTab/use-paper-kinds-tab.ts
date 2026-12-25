import type { StaffPaperKind } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t, usePermissions } from '@ab/web-kit';
import { hrErrorText, kindWrites, paperKinds, useHrWrite } from '@/features/people/staff/api';
import type { TabPageProps } from '@/features/people/staff/settings/tab-page.types';

/** The kinds with their «required» switch, saved at once, and the one open form. */
export function usePaperKindsTab({ adding, onAdded }: TabPageProps) {
  const [editing, setEditing] = useState<StaffPaperKind | null>(null);
  const { can } = usePermissions();
  const save = useHrWrite(kindWrites.edit);
  const isSaving = (kind: StaffPaperKind) => save.isPending && save.variables.id === kind.id;
  const close = () => {
    setEditing(null);
    onAdded();
  };
  return {
    words: t.hr.paperKinds,
    kinds: useQuery(paperKinds),
    error: hrErrorText(save.error),
    dialog: adding || editing !== null ? { kind: editing, onClose: close } : null,
    row: {
      canWrite: can('settings.write'),
      isRequired: (kind: StaffPaperKind) =>
        isSaving(kind) ? save.variables?.patch.required === true : kind.required,
      onRequire: (kind: StaffPaperKind, required: boolean) => {
        if (!save.isPending) save.mutate({ id: kind.id, patch: { required } });
      },
      onEdit: setEditing,
    },
  };
}
