import { cn, Icon, NuqtaGlyph, t } from '@ab/web-kit';
import { actionName } from '@/features/messaging/notification-rules/rule-text';
import type { RenewalPreviewLineProps } from './RenewalPreviewLine.types';
import {
  endedText,
  lastPriceText,
  newPriceText,
  verdictLook,
  verdictWords,
} from './renewal-preview-line.helpers';

/** One finished package: whose it is, what the platform would do, both prices and the message. */
export function RenewalPreviewLine({ row }: RenewalPreviewLineProps) {
  const look = verdictLook(row.verdict);
  const newPrice = newPriceText(row);
  return (
    <li className="grid gap-2 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4 className="font-semibold text-ink">{row.student.name}</h4>
        <p className="text-xs text-ink-3">{endedText(row)}</p>
      </div>
      <p className={cn('flex items-start gap-2 text-sm font-medium', look.className)}>
        <NuqtaGlyph shape={look.shape} className="mt-1.5" />
        <span className="first-letter:uppercase">{verdictWords(row.verdict)}</span>
      </p>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="text-ink-3">{t.paymentLinks.auto.preview.lastPrice}</dt>
          <dd className="tabular-nums">
            <bdi>{lastPriceText(row)}</bdi>
          </dd>
        </div>
        {newPrice !== null && (
          <div className="flex gap-2">
            <dt className="text-ink-3">{t.paymentLinks.auto.preview.newPrice}</dt>
            <dd className="tabular-nums">
              <bdi>{newPrice}</bdi>
            </dd>
          </div>
        )}
      </dl>
      {row.text !== null && (
        <details className="group">
          <summary
            aria-label={actionName(t.paymentLinks.auto.preview.text, row.student.name)}
            className="inline-flex min-h-11 sm:min-h-8 cursor-pointer items-center gap-1 text-sm font-semibold text-lapis"
          >
            {t.paymentLinks.auto.preview.text}
            <Icon name="chevron-down" className="transition-transform group-open:rotate-180" />
          </summary>
          <p dir="auto" className="rounded-md bg-sunk p-3 text-sm break-words whitespace-pre-line">
            {row.text}
          </p>
        </details>
      )}
    </li>
  );
}
