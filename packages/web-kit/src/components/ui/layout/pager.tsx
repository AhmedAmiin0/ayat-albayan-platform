import { t } from '@ab/web-kit/lib/i18n/i18n';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { Icon } from '@ab/web-kit/components/ui/display/icon';
import { pageCount } from './page-list';
import { PageSteps } from './PageSteps';

export interface PagerProps {
  /** 1-based current page. */
  page: number;
  total: number;
  pageSize: number;
  onPage: (page: number) => void;
}

/** R-NFR-08, docs/07 §6; nothing for an empty list, steps only with more than one page. */
export function Pager({ page, total, pageSize, onPage }: PagerProps) {
  if (total === 0) return null;
  const pages = pageCount(total, pageSize);
  const shown = Math.max(0, Math.min(pageSize, total - (page - 1) * pageSize));
  const count = t.common.showing.replace('{shown}', String(shown)).replace('{total}', String(total));

  return (
    <nav
      aria-label={t.common.pages}
      className="flex flex-wrap items-center justify-center gap-3 pt-3.5 text-xs text-ink-3 sm:justify-between"
    >
      <span className="w-full text-center tabular-nums sm:w-auto">{count}</span>
      {pages > 1 && (
        <>
          <PageSteps page={page} pages={pages} onPage={onPage} />
          <div className="flex gap-1.5">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
              <Icon name="chevron-right" />
              {t.common.prevPage}
            </Button>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
              {t.common.nextPage}
              <Icon name="chevron-left" />
            </Button>
          </div>
        </>
      )}
    </nav>
  );
}
