import { t } from '@ab/web-kit';
import type { PreviewBannerProps } from './PreviewBanner.types';

/** The preview banner: everything under it is read-only. */
export function PreviewBanner({ as }: PreviewBannerProps) {
  const text = t.crm.inbox.screen.previewBanner.replace('{role}', t.crm.inbox.screen.roles[as]);
  return (
    <p
      role="status"
      className="rounded-md border border-act bg-act-soft px-3 py-2 text-xs text-act"
    >
      {text}
    </p>
  );
}
