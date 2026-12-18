import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MarkedPageProps } from './MarkedPage.types';
import { PageLayer } from './PageLayer';
import { markedPageView } from './marked-page.helpers';

/**
 * One page at its own proportions with its marks in the image's pixels on top. The page image is
 * always light, so it keeps the light theme's colours on a dark screen, as in the room.
 */
export function MarkedPage({ page }: MarkedPageProps) {
  const p = markedPageView(page);
  return (
    <li>
      <figure className="grid gap-3">
        <div
          data-theme="light"
          className="relative w-full max-w-md"
          style={{ aspectRatio: `${p.box.w} / ${p.box.h}` }}
        >
          <img
            src={p.url}
            alt={p.line}
            width={p.box.w}
            height={p.box.h}
            loading="lazy"
            draggable={false}
            className="absolute inset-0 size-full rounded-md bg-raised object-contain"
          />
          <PageLayer box={p.box} rings={p.rings} bands={p.bands} />
        </div>
        <figcaption className="grid gap-1">
          <span className="text-sm font-semibold text-ink-3">{t.bookPages.marked}</span>
          <span className="text-ink">{p.line}</span>
        </figcaption>
      </figure>
    </li>
  );
}
