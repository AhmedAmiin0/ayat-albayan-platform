import { cn } from '@ab/web-kit/lib/utils';
import { Rosette } from '@ab/web-kit/components/ui/display/rosette';
import { pageList } from '@ab/web-kit/components/ui/layout/page-list';
import type { PageStepsProps } from './PageSteps.types';

/** The numbered page buttons, with a gap mark where pages are left out. */
export function PageSteps({ page, pages, onPage }: PageStepsProps) {
  return (
    <ol className="flex items-center gap-0.5">
      {pageList(page, pages).map((n, i) =>
        n === 'gap' ? (
          <li key={`gap-${i}`} aria-hidden="true" className="grid min-w-9 place-items-center">
            …
          </li>
        ) : (
          <li key={n}>
            <button
              type="button"
              aria-current={n === page ? 'page' : undefined}
              onClick={() => onPage(n)}
              className={cn(
                'grid h-11 min-w-11 place-items-center rounded-md text-ink-2 tabular-nums sm:h-9 sm:min-w-9',
                n === page ? 'text-ink' : 'hover:bg-sunk',
              )}
            >
              {n === page ? <Rosette value={n} /> : n}
            </button>
          </li>
        ),
      )}
    </ol>
  );
}
