import { cardClass } from '@ab/web-kit/components/ui/surface/Card';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { PrepareCardProps } from './PrepareCard.types';
import { prepareLines } from './prepare-card.helpers';

export function PrepareCard({ lessons }: PrepareCardProps) {
  const lines = prepareLines(lessons);
  if (!lines) return null;
  return (
    <section aria-label={t.portal.prepareTitle} className={`${cardClass} grid gap-2 p-4`}>
      <h3 className="font-display text-body font-bold">{t.portal.prepareTitle}</h3>
      <dl className="grid gap-2">
        {lines.map(([label, text]) => (
          <div key={label} className="grid gap-0.5">
            <dt className="text-xs text-ink-3">{label}</dt>
            <dd dir="auto" className="whitespace-pre-line text-sm text-ink">
              {text}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
