import { QueryState, t } from '@ab/web-kit';
import type { RenewalPreviewListProps } from './RenewalPreviewList.types';
import { RenewalPreviewLine } from './RenewalPreviewLine';
import { isEmptyPreview } from './renewal-preview-list.helpers';

/** The packages that finished lately, the newest first. */
export function RenewalPreviewList({ preview }: RenewalPreviewListProps) {
  return (
    <QueryState
      query={preview}
      isEmpty={isEmptyPreview}
      empty={<p className="text-sm text-ink-2">{t.paymentLinks.auto.preview.empty}</p>}
    >
      {(list) => (
        <ul className="divide-y divide-rule">
          {list.rows.map((row) => (
            <RenewalPreviewLine key={row.subscription_id} row={row} />
          ))}
        </ul>
      )}
    </QueryState>
  );
}
