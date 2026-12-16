import { pathKey } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { MetaAppsTab } from '@/ops/meta-apps/MetaAppsTab/MetaAppsTab';

/** Signed in without numbers.manage: the list only. */
export const READER = ['settings.read'];

/** Renders the tab as a full-access admin, or as one holding only `permissions`. */
export async function renderTab(permissions?: string[]) {
  const client = createTestQueryClient();
  if (permissions) client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions });
  await renderWithQuery(<MetaAppsTab />, client);
}
