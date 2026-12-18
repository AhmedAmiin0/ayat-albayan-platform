import { cn } from '@ab/web-kit/lib/utils';
import { BAND_FILL, RING_DASH, RING_LOOK } from '@ab/web-kit/classroom/room/books/book-look';
import {
  RING_RADIUS,
  RING_STROKE,
} from '@ab/web-kit/classroom/room/books/stage/BookPage/book-page.helpers';
import type { PageLayerProps } from './PageLayer.types';

/** The bands under the rings, drawn as the live page draws them; the image's alt says it all. */
export function PageLayer({ box, rings, bands }: PageLayerProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${box.w} ${box.h}`}
      data-testid="marked-page-layer"
      className="pointer-events-none absolute inset-0 size-full rounded-md"
    >
      {bands.map((b) => (
        <rect
          key={b.id}
          data-testid="marked-band"
          data-color={b.c}
          x={b.x * box.w}
          y={b.y * box.h}
          width={b.w * box.w}
          height={b.h * box.h}
          className={cn('opacity-60 mix-blend-multiply', BAND_FILL[b.c])}
        />
      ))}
      {rings.map((r) => (
        <circle
          key={r.id}
          data-testid="marked-ring"
          data-kind={r.k}
          cx={r.x * box.w}
          cy={r.y * box.h}
          r={RING_RADIUS * box.w}
          strokeWidth={RING_STROKE * box.w}
          strokeDasharray={RING_DASH[r.k] ?? undefined}
          className={cn('fill-none', RING_LOOK[r.k])}
        />
      ))}
    </svg>
  );
}
