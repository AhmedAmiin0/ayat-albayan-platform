import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { cn } from '@ab/web-kit/lib/utils';
import { BookRefused } from './BookRefused';

const noop = () => undefined;
const SHOWN = { shown: true, show: noop, hide: noop };
const WIDTHS = [
  { px: 360, className: 'w-90' },
  { px: 390, className: 'w-97.5' },
];

/**
 * The line over the room's controls, at 360 and 390 px in RTL and LTR, light and dark. Hidden, it
 * draws nothing. It is said politely and goes by itself: there is nothing to press, so no 44 px
 * target. Each frame holds its own fixed line (`contain-layout`).
 */
export function BookRefusedShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.flatMap((f) =>
        WIDTHS.map(({ px, className }) => (
          <section
            key={`${f.key}-${px}`}
            aria-label={`${f.key}-${px}`}
            dir={f.dir}
            data-theme={f.theme}
            className={cn('h-44 bg-page contain-layout', className)}
          >
            <BookRefused refused={SHOWN} />
          </section>
        )),
      )}
    </div>
  );
}
