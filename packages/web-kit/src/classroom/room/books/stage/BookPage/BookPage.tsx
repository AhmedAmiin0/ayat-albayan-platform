import { cn } from '@ab/web-kit/lib/utils';
import { RING_DASH, RING_LOOK } from '@ab/web-kit/classroom/room/books/book-look';
import { POINTER_RADIUS, RING_RADIUS, RING_STROKE } from './book-page.helpers';
import type { BookPageProps } from './BookPage.types';
import { useBookPage } from './use-book-page';

/**
 * The page image at its own proportions with an SVG layer in the image's pixels on top: rings
 * land on the same spot of the page on any screen (docs/74, x and y in page units).
 */
export function BookPage(props: BookPageProps) {
  const p = useBookPage(props);
  return (
    <div className="relative mx-auto w-full max-w-3xl" style={{ aspectRatio: `${p.w} / ${p.h}` }}>
      <img
        src={p.url}
        alt={p.alt}
        width={p.w}
        height={p.h}
        draggable={false}
        data-testid="book-page-image"
        className="absolute inset-0 size-full rounded-md bg-raised object-contain"
      />
      <svg
        role="img"
        aria-label={p.label}
        viewBox={`0 0 ${p.w} ${p.h}`}
        data-testid="book-page-layer"
        className={cn('absolute inset-0 size-full touch-none', p.canMark && 'cursor-crosshair')}
        onPointerUp={p.tap}
      >
        {p.rings.map((r) => (
          <circle
            key={r.id}
            data-testid="book-ring"
            data-kind={r.k}
            cx={r.x * p.w}
            cy={r.y * p.h}
            r={RING_RADIUS * p.w}
            strokeWidth={RING_STROKE * p.w}
            strokeDasharray={RING_DASH[r.k] ?? undefined}
            className={cn('fill-none', RING_LOOK[r.k])}
          />
        ))}
        {p.pointers.map((q) => (
          <circle
            key={q.who}
            data-testid="book-pointer"
            data-lead={q.lead}
            cx={q.x * p.w}
            cy={q.y * p.h}
            r={POINTER_RADIUS * p.w}
            className={q.lead ? 'fill-lapis opacity-70' : 'fill-act opacity-70'}
          />
        ))}
      </svg>
    </div>
  );
}
