import { Button, t } from '@ab/web-kit';
import type { StagePagerProps } from './StagePager.types';

/** Keyset paging under the list box: back walks the cursors seen, next takes the page's cursor. */
export function StagePager({ hasPrev, next, onPrev, onNext }: StagePagerProps) {
  const cursor = next ?? '';
  return (
    <nav aria-label={t.crm.pipeline.title} className="mt-3 flex justify-end gap-2">
      <Button variant="secondary" size="sm" disabled={!hasPrev} onClick={onPrev}>
        {t.crm.pipeline.states.previous}
      </Button>
      <Button variant="secondary" size="sm" disabled={next === null} onClick={() => onNext(cursor)}>
        {t.crm.pipeline.states.next}
      </Button>
    </nav>
  );
}
