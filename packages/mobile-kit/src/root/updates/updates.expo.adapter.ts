import * as Updates from 'expo-updates';
import type { UpdateFetch } from '@ab/client-core';
import { binaryBuild } from './constants-build';
import type { UpdatesPort } from './updates.port';

/** A rollback to the embedded bundle is an update the app must apply too. */
const wantsDownload = (check: { isAvailable: boolean; isRollBackToEmbedded: boolean }): boolean =>
  check.isAvailable || check.isRollBackToEmbedded;

async function fetchIfAvailable(): Promise<UpdateFetch> {
  if (!Updates.isEnabled) return 'none';
  const check = await Updates.checkForUpdateAsync();
  if (!wantsDownload(check)) return 'none';
  const fetched = await Updates.fetchUpdateAsync();
  return fetched.isNew || fetched.isRollBackToEmbedded ? 'ready' : 'none';
}

/** The embedded bundle has an id of its own; only a downloaded update is shown as one. */
const downloadedId = (): string | null => (Updates.isEmbeddedLaunch ? null : Updates.updateId);

export const expoUpdates: UpdatesPort = {
  fetchIfAvailable,
  reload: () => Updates.reloadAsync(),
  running: () => ({ ...binaryBuild(), updateId: downloadedId(), createdAt: Updates.createdAt }),
};
