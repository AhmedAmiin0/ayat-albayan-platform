import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { BookPageProps } from './BookPage.types';
import { PageMarks } from './PageMarks';
import { useBookPage } from './use-book-page';

/**
 * The page image at its own proportions with an SVG layer in the image's pixels on top: rings
 * land on the same spot of the page on any screen (docs/74, x and y in page units). The page
 * image is always light, so its marks keep the light theme's colours in a dark room.
 */
export function BookPage(props: BookPageProps) {
  const p = useBookPage(props);
  return (
    <div
      data-theme="light"
      className="relative mx-auto w-full max-w-3xl"
      style={{ aspectRatio: `${p.box.w} / ${p.box.h}` }}
    >
      <img
        src={p.url}
        alt={p.alt}
        width={p.box.w}
        height={p.box.h}
        draggable={false}
        data-testid="book-page-image"
        className="absolute inset-0 size-full rounded-md bg-raised object-contain"
      />
      <svg
        role={p.canMark ? 'application' : 'img'}
        aria-label={p.label}
        tabIndex={p.canMark ? 0 : undefined}
        viewBox={`0 0 ${p.box.w} ${p.box.h}`}
        data-testid="book-page-layer"
        className={cn(
          'absolute inset-0 size-full touch-manipulation rounded-md',
          'focus-visible:outline-2 focus-visible:outline-ring',
          p.canMark && 'cursor-crosshair',
        )}
        onPointerDown={p.down}
        onPointerUp={p.up}
        onPointerCancel={p.cancel}
        onKeyDown={p.keyDown}
      >
        <PageMarks room={props.room} box={p.box} cursor={p.cursor} />
      </svg>
      {p.anchored && (
        <p role="status" className="absolute inset-x-0 bottom-0 bg-page p-2 text-sm text-ink">
          {t.bookRoom.anchor}
        </p>
      )}
    </div>
  );
}
