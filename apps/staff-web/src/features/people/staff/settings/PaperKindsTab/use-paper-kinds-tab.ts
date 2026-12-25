import type { StaffPaperKind } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t, usePermissions } from '@ab/web-kit';
import { kindWrites, paperKinds } from '@/features/people/staff/api';
import type { TabPageProps } from '@/features/people/staff/settings/tab-page.types';
import { useSwitchSaves } from '@/features/people/staff/settings/use-switch-saves';

/** The kinds with their «required» switch, saved at once, and the one open form. */
export function usePaperKindsTab({ adding, onAdded }: TabPageProps) {
  const [editing, setEditing] = useState<StaffPaperKind | null>(null);
  const { can } = usePermissions();
  const { shown, press, errorOf } = useSwitchSaves(kindWrites.edit);
  const close = () => {
    setEditing(null);
    onAdded();
  };
  return {
    words: t.hr.paperKinds,
    kinds: useQuery(paperKinds),
    errorOf,
    dialog: adding || editing !== null ? { kind: editing, onClose: close } : null,
    row: {
      canWrite: can('settings.write'),
      isRequired: (kind: StaffPaperKind) => shown(kind.id, kind.required),
      onRequire: ({ id }: StaffPaperKind, required: boolean) =>
        press({ id, on: required, input: { id, patch: { required } } }),
      onEdit: setEditing,
    },
  };
}
