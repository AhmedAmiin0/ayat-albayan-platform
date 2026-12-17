import { logWarning } from '../../lib/log/log';
import { storePort, useOutdatedBuild } from '../force-update';
import { useMaintenance } from '../use-maintenance';
import { hiddenWhile } from './root-frame.helpers';

/** An outdated binary can only be updated, so its cover wins over maintenance. */
const UPDATE = {
  view: 'update',
  checking: false,
  retry: () => void storePort().open().catch(logWarning),
} as const;

export function useRootFrame() {
  const maintenance = useMaintenance();
  const { view, checking, retry } = useOutdatedBuild() ? UPDATE : maintenance;
  return { view, checking, retry, hidden: hiddenWhile(view !== 'open') };
}
