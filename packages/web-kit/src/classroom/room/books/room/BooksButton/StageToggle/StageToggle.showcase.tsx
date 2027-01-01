import { stageToggleSamples } from '@ab/client-core/books/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { cn } from '@ab/web-kit/lib/utils';
import { StageToggle } from './StageToggle';

const client = new QueryClient();
const STATES = Object.entries(stageToggleSamples());
const WIDTHS = [
  { px: 360, className: 'w-90' },
  { px: 390, className: 'w-97.5' },
];

/**
 * The four things the button does, at 360 and 390 px in RTL and LTR, light and dark. On a phone's
 * width its icon stands alone and the words are its name; the target is 44 px; nothing moves.
 */
export function StageToggleShowcase() {
  return (
    <QueryClientProvider client={client}>
      <div className="grid gap-3 p-4">
        {SHOWCASE_FRAMES.flatMap((f) =>
          WIDTHS.map(({ px, className }) => (
            <section
              key={`${f.key}-${px}`}
              aria-label={`${f.key}-${px}`}
              dir={f.dir}
              data-theme={f.theme}
              className={cn('flex flex-wrap gap-2 bg-page p-3', className)}
            >
              {STATES.map(([state, props]) => (
                <StageToggle key={state} {...props} />
              ))}
            </section>
          )),
        )}
      </div>
    </QueryClientProvider>
  );
}
