import { Button, t } from '@ab/web-kit';
import type { SyncButtonProps } from './SyncButton.types';

export function SyncButton({ name, syncing, onSync }: SyncButtonProps) {
  const p = t.templates.perNumber;
  return (
    <Button
      variant="secondary"
      size="sm"
      className="ms-auto"
      aria-label={(syncing ? p.syncingFor : p.syncFor).replace('{line}', name)}
      disabled={syncing}
      onClick={onSync}
    >
      {syncing ? p.syncing : p.sync}
    </Button>
  );
}
