import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import type { DealsBlockProps } from './DealsBlock.types';
import { useDealsBlock } from './use-deals-block';

/** The contact's deals: title, place and owner, each opening its stage on the board. */
export function DealsBlock(props: DealsBlockProps) {
  const v = useDealsBlock(props);
  if (!v.shown) return null;
  return (
    <section aria-label={t.crm.pipeline.deals.block} className="grid gap-1.5">
      <h3 className="text-xs font-semibold text-ink-2">{t.crm.pipeline.deals.block}</h3>
      {v.none && <p className="text-xs text-ink-3">{t.crm.pipeline.deals.none}</p>}
      {v.rows.map((row) => (
        <div key={row.id} className="grid min-w-0 gap-0.5 rounded-md bg-sunk px-2.5 py-2">
          <p className="min-w-0 max-w-full font-semibold wrap-anywhere">{row.title}</p>
          <p className="min-w-0 text-xs text-ink-2 wrap-anywhere">{row.place}</p>
          <p className="text-xs text-ink-3">{row.owner}</p>
          <Link
            {...row.link}
            className="text-xs font-semibold text-lapis underline underline-offset-4 hover:no-underline"
          >
            {t.crm.pipeline.deals.open}
          </Link>
        </div>
      ))}
    </section>
  );
}
