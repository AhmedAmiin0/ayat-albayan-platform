import { Card, FormAlert, Switch, t } from '@ab/web-kit';
import type { BackupCardProps } from './BackupCard.types';
import { useBackupCard } from './use-backup-card';

/** Whether the weekly copy on Google Drive takes the papers too: off until the academy says so. */
export function BackupCard(props: BackupCardProps) {
  const { shown, canWrite, error, toggle } = useBackupCard(props);
  const { name, desc } = t.hr.settings.papers_backup;
  return (
    <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
      <div className="min-w-0 max-w-prose flex-1 basis-60">
        <h2 className="text-sm font-semibold">{name}</h2>
        <p className="text-sm text-ink-2">{desc}</p>
      </div>
      <Switch
        checked={shown}
        label={name}
        words={t.hr.settingsPage.words}
        disabled={!canWrite}
        onCheckedChange={toggle}
      />
      {error !== null && <FormAlert className="basis-full">{error}</FormAlert>}
    </Card>
  );
}
