import { t } from '@ab/web-kit';

export function FormSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid gap-4 py-2">
      <span className="sr-only">{t.feedback.loading}</span>
      {[0, 1, 2].map((i) => (
        <span key={i} aria-hidden="true" className="h-12 animate-pulse rounded-md bg-sunk" />
      ))}
    </div>
  );
}
