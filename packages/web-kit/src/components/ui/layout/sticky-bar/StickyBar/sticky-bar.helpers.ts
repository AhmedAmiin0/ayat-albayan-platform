import { cn } from '@ab/web-kit/lib/utils';

const SURFACE = { page: 'bg-page', card: 'bg-card' } as const;

export function stickyBarClass(surface: keyof typeof SURFACE, className?: string): string {
  return cn(
    'sticky bottom-0 z-10 grid gap-2 border-t border-rule py-3',
    SURFACE[surface],
    className,
  );
}
