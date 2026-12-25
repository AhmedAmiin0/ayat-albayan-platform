import { useQueryClient } from '@tanstack/react-query';
import { t, usePermissions } from '@ab/web-kit';
import { hrErrorText, hrSettings, hrWrites, useHrWrite } from '@/features/people/staff/api';
import type { BackupCardProps } from './BackupCard.types';

export function useBackupCard({ on }: BackupCardProps) {
  const client = useQueryClient();
  const { can } = usePermissions();
  const save = useHrWrite(hrWrites.saveValues, (view) =>
    client.setQueryData(hrSettings.queryKey, view),
  );
  return {
    words: t.hr.settings.papers_backup,
    shown: save.isPending ? save.variables.papers_backup === true : on,
    canWrite: can('settings.write'),
    error: hrErrorText(save.error),
    toggle: (papers_backup: boolean) => {
      if (!save.isPending) save.mutate({ papers_backup });
    },
  };
}
