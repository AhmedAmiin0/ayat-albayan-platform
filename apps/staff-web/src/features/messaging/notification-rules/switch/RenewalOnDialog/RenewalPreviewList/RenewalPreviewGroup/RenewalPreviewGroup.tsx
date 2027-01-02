import { t } from '@ab/web-kit';
import { RenewalPreviewLine } from '@/features/messaging/notification-rules/switch/RenewalOnDialog/RenewalPreviewList/RenewalPreviewLine';
import type { RenewalPreviewGroupProps } from './RenewalPreviewGroup.types';
import { useRenewalPreviewGroup } from './use-renewal-preview-group';

/** The packages the same thing would have happened with. */
export function RenewalPreviewGroup({ kind, rows }: RenewalPreviewGroupProps) {
  const { titleId } = useRenewalPreviewGroup();
  return (
    <section aria-labelledby={titleId} className="grid gap-3">
      <h3 id={titleId} className="border-b border-rule pb-1 text-sm font-semibold text-ink-2">
        {t.paymentLinks.auto.preview.counts[kind]}
      </h3>
      <ul className="divide-y divide-rule">
        {rows.map((row) => (
          <RenewalPreviewLine key={row.subscription_id} row={row} />
        ))}
      </ul>
    </section>
  );
}
