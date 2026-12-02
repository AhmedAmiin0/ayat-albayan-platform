import { Skeleton, t } from '@ab/web-kit';

/** Row-shaped bars and the words for screen readers; no role (the page owns role=status). */
export function Loading() {
  return (
    <div aria-busy="true" className="grid gap-3 py-3">
      <span className="sr-only">{t.common.loading}</span>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className={i % 2 ? 'w-2/3' : 'w-1/2'} />
      ))}
    </div>
  );
}
