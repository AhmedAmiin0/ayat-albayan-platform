import { backupRoutes } from '@ab/shared';
import type { Call } from '../../core/http';
import type { BackupCalls } from './backup-api.types';

/** The Drive backup's status line (docs/45 §5), on one api client. */
export function backupCalls(call: Call): BackupCalls {
  return {
    status: () => call({ route: backupRoutes.status }),
  };
}
