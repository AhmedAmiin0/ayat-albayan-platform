import { t } from '@ab/web-kit';
import { TH } from '@/features/platform/settings/pages/communications/overview/overview-table';
import type { SavedRepliesHeadProps } from './SavedRepliesHead.types';

export function SavedRepliesHead({ manage }: SavedRepliesHeadProps) {
  const cols = [t.savedReplies.colTitle, t.savedReplies.colPreview, t.savedReplies.colAttachment];
  return (
    <thead>
      <tr>
        {manage && (
          <th scope="col" className={TH}>
            {t.savedReplies.colOrder}
          </th>
        )}
        {cols.map((label) => (
          <th key={label} scope="col" className={TH}>
            {label}
          </th>
        ))}
        {manage && (
          <th scope="col" className={TH}>
            <span className="sr-only">{t.common.actions}</span>
          </th>
        )}
      </tr>
    </thead>
  );
}
