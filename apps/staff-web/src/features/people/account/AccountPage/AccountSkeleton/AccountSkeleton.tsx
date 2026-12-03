import { Skeleton, t } from '@ab/web-kit';

export function AccountSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid gap-6 pt-2">
      <span className="sr-only">{t.account.loading}</span>
      <span aria-hidden="true" className="flex items-center gap-6">
        <Skeleton className="size-24 shrink-0 rounded-full" />
        <span className="grid flex-1 gap-2">
          <Skeleton className="w-1/3" />
          <Skeleton className="h-3 w-1/4" />
        </span>
      </span>
      {[0, 1, 2].map((i) => (
        <span key={i} aria-hidden="true" className="grid gap-2 border-t border-rule pt-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-10 max-w-[34rem]" />
        </span>
      ))}
    </div>
  );
}
