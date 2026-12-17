import { cn } from '@ab/web-kit/lib/utils';
import type { SkeletonProps } from './Skeleton.types';

/** One shimmering placeholder bar (motion.css `.ab-skeleton`; still under reduced motion). */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('ab-skeleton block h-4 animate-shimmer rounded-sm', className)}
    />
  );
}
