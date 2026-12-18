import { cn } from '@ab/web-kit/lib/utils';
import { BAND_FILL } from '@ab/web-kit/classroom/room/books/book-look';
import type { PageBandsProps } from './PageBands.types';
import { usePageBandsLayer } from './use-page-bands';

/** The highlighter's bands: a translucent fill, so the print under it stays readable. */
export function PageBands(props: PageBandsProps) {
  const p = usePageBandsLayer(props);
  return (
    <>
      {p.bands.map((b) => (
        <rect
          key={b.id}
          data-testid="book-band"
          data-color={b.c}
          x={b.x * p.box.w}
          y={b.y * p.box.h}
          width={b.w * p.box.w}
          height={b.h * p.box.h}
          className={cn('opacity-60 mix-blend-multiply', BAND_FILL[b.c])}
        />
      ))}
    </>
  );
}
