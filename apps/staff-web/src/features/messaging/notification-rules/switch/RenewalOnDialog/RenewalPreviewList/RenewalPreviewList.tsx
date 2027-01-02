import { QueryState, t } from '@ab/web-kit';
import type { RenewalPreviewListProps } from './RenewalPreviewList.types';
import { RenewalPreviewGroup } from './RenewalPreviewGroup';
import { countsText, groupsOf, isEmptyPreview, notAllText } from './renewal-preview-list.helpers';

/** The packages that finished lately, by what would have happened with them. */
export function RenewalPreviewList({ preview }: RenewalPreviewListProps) {
  return (
    <QueryState
      query={preview}
      isEmpty={isEmptyPreview}
      empty={<p className="text-sm text-ink-2">{t.paymentLinks.auto.preview.empty}</p>}
    >
      {(list) => (
        <div className="grid gap-4">
          <div className="grid gap-1 text-sm text-ink-2">
            <p>{t.paymentLinks.auto.preview.listIntro}</p>
            <p className="font-semibold text-ink tabular-nums">{countsText(list)}</p>
            <p className="empty:hidden">{notAllText(list)}</p>
          </div>
          {groupsOf(list).map((group) => (
            <RenewalPreviewGroup key={group.kind} {...group} />
          ))}
        </div>
      )}
    </QueryState>
  );
}
