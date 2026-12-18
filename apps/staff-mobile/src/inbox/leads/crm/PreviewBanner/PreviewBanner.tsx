import { Notice, t } from '@ab/mobile-kit';
import type { PreviewBannerProps } from './PreviewBanner.types';

/** «معاينة كما يراها …»: read only, nothing is saved. */
export function PreviewBanner({ as }: PreviewBannerProps) {
  const role = as === undefined ? null : t.crm.inbox.screen.roles[as];
  if (role === null) return null;
  return <Notice message={t.crm.inbox.screen.previewBanner.replace('{role}', role)} />;
}
